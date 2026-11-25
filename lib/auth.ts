import { getIronSession, IronSession } from 'iron-session'
import { cookies } from 'next/headers'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'

export interface SessionData {
  userId: string
  email: string
  primaryRole: string
  isAdmin: boolean
  isLoggedIn: boolean
}

export const sessionOptions = {
  password: process.env.SESSION_SECRET as string,
  cookieName: 'foundry-session',
  cookieOptions: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'lax' as const,
    maxAge: 60 * 60 * 24 * 7, // 7 days
  },
}

export async function getSession(): Promise<IronSession<SessionData>> {
  const cookieStore = await cookies()
  const session = await getIronSession<SessionData>(cookieStore, sessionOptions)

  // The cookie is only a claim. Re-check it against the database on every
  // request so deactivated users lose access immediately and admin rights
  // reflect the current DB value rather than whatever was true at login.
  // (Mutations here are in-memory only; the cookie itself is cleared by proxy.ts.)
  if (session.isLoggedIn && session.userId) {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { isActive: true, isAdmin: true },
    })
    if (!user || !user.isActive) {
      session.isLoggedIn = false
      session.isAdmin = false
    } else {
      session.isAdmin = user.isAdmin
    }
  }

  return session
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12)
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash)
}
