import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { startSession, primaryRoleOf } from '@/lib/auth'
import { bootstrapAdminEmails, checkRoleIdentity, type SignInError, type VerifiedIdentity } from '@/lib/access'
import { appUrl, callbackUrl, completeAuthorization, getProvider, OAuthError, OAUTH_COOKIE, readState } from '@/lib/oauth'
import { clientIp, hit, isLimited } from '@/lib/rate-limit'

const userInclude = { roles: { select: { role: true, isPrimary: true } } } as const

// GET /api/auth/callback/:provider?code=...&state=...
export async function GET(req: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  const base = appUrl(req.nextUrl.origin)
  const go = (path: string) => NextResponse.redirect(new URL(path, base))
  const fail = (error: SignInError, to = '/login') => go(`${to}?error=${error}`)

  const ipKey = `oauth-cb:ip:${clientIp(req)}`
  if (isLimited(ipKey, 30).limited) return fail('rate_limited')
  hit(ipKey, 10 * 60 * 1000)

  // The state cookie is single-use: read it, then clear it whatever happens.
  const store = await cookies()
  const st = await readState(store.get(OAUTH_COOKIE)?.value)
  store.delete({ name: OAUTH_COOKIE, path: '/api/auth/callback' })

  const { provider: slug } = await params
  const provider = getProvider(slug)
  const sp = req.nextUrl.searchParams
  const code = sp.get('code')

  if (!provider) return fail('provider_unavailable')
  if (!st || st.provider !== provider.slug || sp.get('state') !== st.state) return fail('invalid_request')
  // User pressed "Cancel" at the provider, or the provider refused.
  if (sp.get('error') || !code) return fail('oauth_failed', st.mode === 'signup' ? '/register' : '/login')

  let identity: VerifiedIdentity
  try {
    identity = await completeAuthorization({
      provider,
      code,
      redirectUri: callbackUrl(base, provider.slug),
      st,
    })
  } catch (e) {
    console.error('OAuth exchange failed:', e instanceof Error ? e.message : e)
    return fail(e instanceof OAuthError ? e.code : 'oauth_failed')
  }

  const isBootstrapAdmin = bootstrapAdminEmails().includes(identity.email)

  // 1. An identity we have seen before, 2. else an existing user with this
  //    provider-verified email (links the new sign-in method to that account).
  const linked = await prisma.account.findUnique({
    where: { provider_providerAccountId: { provider: identity.provider, providerAccountId: identity.subject } },
    include: { user: { include: userInclude } },
  })
  let user =
    linked?.user ??
    (await prisma.user.findFirst({
      where: { email: { equals: identity.email, mode: 'insensitive' } },
      include: userInclude,
    }))

  if (user) {
    if (!user.isActive) return fail('account_disabled')

    // Re-check the role's sign-in rule every time, not just at sign-up.
    const role = primaryRoleOf(user.roles)
    if (role && !user.isAdmin) {
      const decision = checkRoleIdentity(role, identity)
      if (!decision.ok) return fail(decision.error)
    }

    user = await prisma.user.update({
      where: { id: user.id },
      data: {
        lastLoginAt: new Date(),
        ...(isBootstrapAdmin ? { isAdmin: true, isApproved: true } : {}),
        accounts: {
          upsert: {
            where: { provider_providerAccountId: { provider: identity.provider, providerAccountId: identity.subject } },
            update: { email: identity.email, hostedDomain: identity.hostedDomain ?? null, lastUsedAt: new Date() },
            create: {
              provider: identity.provider,
              providerAccountId: identity.subject,
              email: identity.email,
              hostedDomain: identity.hostedDomain ?? null,
            },
          },
        },
      },
      include: userInclude,
    })
  } else {
    if (st.mode !== 'signup' || !st.role) return fail('no_account', '/register')

    const decision = checkRoleIdentity(st.role, identity)
    if (!decision.ok) return fail(decision.error, '/register')
    const approved = decision.approved || isBootstrapAdmin

    try {
      user = await prisma.user.create({
        data: {
          email: identity.email,
          isApproved: approved,
          isAdmin: isBootstrapAdmin,
          lastLoginAt: new Date(),
          roles: { create: { role: st.role, isPrimary: true } },
          profile: { create: { displayName: identity.name, avatarUrl: identity.picture } },
          accounts: {
            create: {
              provider: identity.provider,
              providerAccountId: identity.subject,
              email: identity.email,
              hostedDomain: identity.hostedDomain ?? null,
            },
          },
        },
        include: userInclude,
      })
    } catch (e) {
      // Lost a race with a parallel sign-up for the same email.
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return fail('oauth_failed')
      throw e
    }

    if (!approved) {
      const admins = await prisma.user.findMany({ where: { isAdmin: true, isActive: true }, select: { id: true } })
      if (admins.length) {
        await prisma.notification.createMany({
          data: admins.map(a => ({
            userId: a.id,
            type: 'USER_PENDING_APPROVAL',
            message: `${identity.name} (${identity.email}) joined as ${st.role} and is waiting for approval.`,
            relatedEntityId: user!.id,
          })),
        })
      }
    }
  }

  await startSession(user)
  return go(user.isApproved || user.isAdmin ? '/dashboard' : '/pending')
}
