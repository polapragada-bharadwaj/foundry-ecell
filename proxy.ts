import { NextRequest, NextResponse } from 'next/server'
import { getIronSession } from 'iron-session'
import { prisma } from '@/lib/prisma'
import { sessionOptions, type SessionData } from '@/lib/auth'

// Next.js 16: Proxy (formerly Middleware) runs on the Node.js runtime,
// so it can check the database directly.

const protectedRoutes = ['/dashboard', '/profile', '/opportunities/new', '/network']
const adminRoutes = ['/admin']
const authRoutes = ['/login', '/register']

// Redirect while keeping any Set-Cookie headers (e.g. a cleared session).
function redirectTo(path: string, req: NextRequest, from: NextResponse) {
  const res = NextResponse.redirect(new URL(path, req.url))
  for (const cookie of from.headers.getSetCookie()) res.headers.append('set-cookie', cookie)
  return res
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl

  const isProtected = protectedRoutes.some(r => pathname.startsWith(r))
  const isAdminRoute = adminRoutes.some(r => pathname.startsWith(r))
  const isAuthRoute = authRoutes.some(r => pathname.startsWith(r))

  const response = NextResponse.next()
  const session = await getIronSession<SessionData>(req, response, sessionOptions)

  let isLoggedIn = Boolean(session.isLoggedIn && session.userId)
  let isAdmin = false

  if (isLoggedIn) {
    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { isActive: true, isAdmin: true },
    })
    if (!user || !user.isActive) {
      // Deactivated or deleted: clear the cookie so the user is logged out.
      session.destroy()
      isLoggedIn = false
    } else {
      isAdmin = user.isAdmin
    }
  }

  if ((isProtected || isAdminRoute) && !isLoggedIn) {
    return redirectTo('/login', req, response)
  }

  if (isAdminRoute && !isAdmin) {
    return redirectTo('/dashboard', req, response)
  }

  if (isAuthRoute && isLoggedIn) {
    return redirectTo('/dashboard', req, response)
  }

  return response
}

export const config = {
  matcher: ['/dashboard/:path*', '/profile/:path*', '/admin/:path*', '/network/:path*', '/login', '/register', '/opportunities/new'],
}
