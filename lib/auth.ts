import { getIronSession, IronSession } from 'iron-session'
import { cookies } from 'next/headers'
import type { Role } from '@prisma/client'
import { prisma } from '@/lib/prisma'

export interface SessionData {
  userId: string
  email: string
  primaryRole: string
  isAdmin: boolean
  /** True only for an active, approved account whose session is still current. */
  isLoggedIn: boolean
  /** Signed in, but an admin has not approved the account yet. */
  pendingApproval?: boolean
  /** Must match User.sessionVersion, or the session has been revoked. */
  ver: number
}

const secret = process.env.SESSION_SECRET
if (!secret || secret.length < 32) {
  // iron-session also enforces this; fail with a clearer message.
  throw new Error('SESSION_SECRET must be set to at least 32 random characters.')
}

export const SESSION_MAX_AGE = 60 * 60 * 24 * 7 // 7 days

export const sessionOptions = {
  password: secret,
  // __Host- prefix: browser only accepts it over HTTPS, with Path=/ and no Domain,
  // so a sibling subdomain cannot plant or overwrite it.
  cookieName: process.env.NODE_ENV === 'production' ? '__Host-foundry-session' : 'foundry-session',
  ttl: SESSION_MAX_AGE,
  cookieOptions: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: SESSION_MAX_AGE,
  },
}

/**
 * The cookie is only a claim. Re-check it against the database: deactivated
 * users, revoked sessions, approval, admin rights and role all come from the
 * DB on every request. Mutates the session in memory; the caller decides
 * whether to persist or destroy it.
 */
export async function refreshSession(session: IronSession<SessionData>): Promise<'anon' | 'pending' | 'active'> {
  if (!session.userId) {
    session.isLoggedIn = false
    session.isAdmin = false
    session.pendingApproval = false
    return 'anon'
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      isActive: true,
      isApproved: true,
      isAdmin: true,
      sessionVersion: true,
      roles: { select: { role: true, isPrimary: true } },
    },
  })

  if (!user || !user.isActive || user.sessionVersion !== session.ver) {
    session.isLoggedIn = false
    session.isAdmin = false
    session.pendingApproval = false
    session.userId = ''
    return 'anon'
  }

  session.primaryRole = primaryRoleOf(user.roles) ?? ''
  session.isAdmin = user.isAdmin
  if (!user.isApproved && !user.isAdmin) {
    session.isLoggedIn = false
    session.pendingApproval = true
    return 'pending'
  }
  session.isLoggedIn = true
  session.pendingApproval = false
  return 'active'
}

export async function getSession(): Promise<IronSession<SessionData>> {
  const cookieStore = await cookies()
  const session = await getIronSession<SessionData>(cookieStore, sessionOptions)
  await refreshSession(session)
  return session
}

/** Start a fresh session for `userId` (call only after a verified sign-in). */
export async function startSession(user: {
  id: string
  email: string
  isAdmin: boolean
  isApproved: boolean
  sessionVersion: number
  roles: { role: Role; isPrimary: boolean }[]
}) {
  const cookieStore = await cookies()
  const session = await getIronSession<SessionData>(cookieStore, sessionOptions)
  // Drop anything from a previous session before writing the new identity.
  // (Not destroy(): iron-session 9 refuses to save a destroyed session.)
  for (const key of Object.keys(session)) delete (session as unknown as Record<string, unknown>)[key]
  session.userId = user.id
  session.email = user.email
  session.primaryRole = primaryRoleOf(user.roles) ?? ''
  session.isAdmin = user.isAdmin
  session.isLoggedIn = user.isApproved || user.isAdmin
  session.pendingApproval = !session.isLoggedIn
  session.ver = user.sessionVersion
  await session.save()
}

export function primaryRoleOf(roles: { role: Role; isPrimary: boolean }[]): Role | null {
  return roles.find(r => r.isPrimary)?.role ?? roles[0]?.role ?? null
}
