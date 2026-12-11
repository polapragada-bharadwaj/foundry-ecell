import { NextRequest, NextResponse } from 'next/server'
import type { Role } from '@prisma/client'
import { cookies } from 'next/headers'
import { CAMPUS_ROLES, isSelfServiceRole, universityDomains } from '@/lib/access'
import { appUrl, beginAuthorization, callbackUrl, getProvider, OAUTH_COOKIE, OAUTH_COOKIE_MAX_AGE } from '@/lib/oauth'
import { clientIp, hit, isLimited } from '@/lib/rate-limit'

// GET /api/auth/oauth/:provider?mode=login
// GET /api/auth/oauth/:provider?mode=signup&role=STUDENT
// Starts the provider sign-in and redirects the browser to it.
export async function GET(req: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  const base = appUrl(req.nextUrl.origin)
  const fail = (error: string, to = '/login') => NextResponse.redirect(new URL(`${to}?error=${error}`, base))

  const ipKey = `oauth:ip:${clientIp(req)}`
  if (isLimited(ipKey, 30).limited) return fail('rate_limited')
  hit(ipKey, 10 * 60 * 1000)

  const { provider: slug } = await params
  const provider = getProvider(slug)
  if (!provider) return fail('provider_unavailable')

  const mode = req.nextUrl.searchParams.get('mode') === 'signup' ? 'signup' : 'login'
  const roleParam = req.nextUrl.searchParams.get('role')
  let role: Role | undefined
  if (mode === 'signup') {
    if (!isSelfServiceRole(roleParam)) return fail('invalid_request', '/register')
    // Campus roles can only ever be satisfied by a university Google account.
    if (CAMPUS_ROLES.has(roleParam) && provider.id !== 'GOOGLE') {
      return fail('campus_requires_university_google', '/register')
    }
    role = roleParam
  }

  const { url, cookie } = await beginAuthorization({
    provider,
    redirectUri: callbackUrl(base, provider.slug),
    mode,
    role,
    hostedDomainHint: role && CAMPUS_ROLES.has(role) ? universityDomains()[0] : undefined,
  })

  const store = await cookies()
  store.set(OAUTH_COOKIE, cookie, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax', // must survive the top-level redirect back from the provider
    path: '/api/auth/callback',
    maxAge: OAUTH_COOKIE_MAX_AGE,
  })

  return NextResponse.redirect(url)
}
