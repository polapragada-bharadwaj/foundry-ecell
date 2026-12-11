import { NextRequest, NextResponse } from 'next/server'
import { getIronSession } from 'iron-session'
import { refreshSession, sessionOptions, type SessionData } from '@/lib/auth'

// Next.js 16: Proxy (formerly Middleware) runs on the Node.js runtime,
// so it can check the database directly.

const protectedRoutes = ['/dashboard', '/profile', '/opportunities/new', '/network']
const adminRoutes = ['/admin']
const authRoutes = ['/login', '/register']
const pendingRoute = '/pending'

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

// Redirect while keeping any Set-Cookie headers (e.g. a cleared session).
function redirectTo(path: string, req: NextRequest, from: NextResponse) {
  const res = NextResponse.redirect(new URL(path, req.url))
  for (const cookie of from.headers.getSetCookie()) res.headers.append('set-cookie', cookie)
  return res
}

/**
 * CSRF defence in depth (the session cookie is already SameSite=Lax): a
 * state-changing API call must come from our own origin. Browsers always send
 * Origin on cross-site POST/PUT/PATCH/DELETE, so a missing header means a
 * non-browser client, which cannot carry a victim's cookie anyway.
 */
function isCrossSite(req: NextRequest): boolean {
  const origin = req.headers.get('origin')
  if (!origin) return req.headers.get('sec-fetch-site') === 'cross-site'
  const allowed = new Set([req.nextUrl.origin])
  if (process.env.APP_URL) allowed.add(new URL(process.env.APP_URL).origin)
  return !allowed.has(origin)
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl

  if (pathname.startsWith('/api/')) {
    if (MUTATING.has(req.method) && isCrossSite(req)) {
      return NextResponse.json({ error: 'Cross-site request blocked.' }, { status: 403 })
    }
    // API handlers authorise themselves via getSession().
    return NextResponse.next()
  }

  const isProtected = protectedRoutes.some(r => pathname.startsWith(r))
  const isAdminRoute = adminRoutes.some(r => pathname.startsWith(r))
  const isAuthRoute = authRoutes.some(r => pathname.startsWith(r))
  const isPendingRoute = pathname === pendingRoute

  const response = NextResponse.next()
  const session = await getIronSession<SessionData>(req, response, sessionOptions)
  const state = await refreshSession(session)

  // Revoked, deactivated or deleted: clear the cookie.
  if (state === 'anon' && req.cookies.has(sessionOptions.cookieName)) session.destroy()

  if (state === 'pending') {
    // Signed in but not approved: the waiting page is all they can see.
    if (isProtected || isAdminRoute || isAuthRoute) return redirectTo(pendingRoute, req, response)
    return response
  }

  if (isPendingRoute) return redirectTo(state === 'active' ? '/dashboard' : '/login', req, response)

  if ((isProtected || isAdminRoute) && state !== 'active') {
    return redirectTo('/login', req, response)
  }

  if (isAdminRoute && !session.isAdmin) {
    return redirectTo('/dashboard', req, response)
  }

  if (isAuthRoute && state === 'active') {
    return redirectTo('/dashboard', req, response)
  }

  return response
}

export const config = {
  matcher: [
    '/dashboard/:path*', '/profile/:path*', '/admin/:path*', '/network/:path*',
    '/login', '/register', '/pending', '/opportunities/new', '/api/:path*',
  ],
}
