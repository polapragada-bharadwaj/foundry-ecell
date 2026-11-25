import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyPassword, getSession } from '@/lib/auth'
import { clientIp, hit, isLimited, reset } from '@/lib/rate-limit'

// Failed-attempt limits per 15-minute window.
const WINDOW_MS = 15 * 60 * 1000
const MAX_FAILS_PER_EMAIL = 5
const MAX_FAILS_PER_IP = 20

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body?.password === 'string' ? body.password : ''

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required.' },
        { status: 400 }
      )
    }

    const emailKey = `login:email:${email}`
    const ipKey = `login:ip:${clientIp(req)}`
    const byEmail = isLimited(emailKey, MAX_FAILS_PER_EMAIL)
    const byIp = isLimited(ipKey, MAX_FAILS_PER_IP)
    if (byEmail.limited || byIp.limited) {
      const retryAfter = Math.max(byEmail.retryAfterSec, byIp.retryAfterSec)
      return NextResponse.json(
        { error: `Too many failed sign-in attempts. Try again in ${Math.ceil(retryAfter / 60)} minute(s).` },
        { status: 429, headers: { 'Retry-After': String(retryAfter) } }
      )
    }

    // Case-insensitive match, so "Founder@Example.com" finds founder@example.com.
    const user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
      include: {
        roles: { where: { isPrimary: true } },
        profile: true,
      },
    })

    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      hit(emailKey, WINDOW_MS)
      hit(ipKey, WINDOW_MS)
      return NextResponse.json(
        { error: 'Invalid email or password.' },
        { status: 401 }
      )
    }

    if (!user.isActive) {
      return NextResponse.json(
        { error: 'Your account has been deactivated. Contact support.' },
        { status: 403 }
      )
    }

    reset(emailKey)

    const primaryRole = user.roles[0]?.role ?? 'STUDENT'

    const session = await getSession()
    session.userId = user.id
    session.email = user.email
    session.primaryRole = primaryRole
    session.isAdmin = user.isAdmin
    session.isLoggedIn = true
    await session.save()

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        primaryRole,
        isAdmin: user.isAdmin,
        displayName: user.profile?.displayName,
      },
    })
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json({ error: 'Login failed.' }, { status: 500 })
  }
}
