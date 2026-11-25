import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { hashPassword, getSession } from '@/lib/auth'
import { Role } from '@prisma/client'
import { clientIp, hit, isLimited } from '@/lib/rate-limit'

// Registration attempts per IP per hour.
const REGISTER_WINDOW_MS = 60 * 60 * 1000
const MAX_REGISTRATIONS_PER_IP = 10

export async function POST(req: NextRequest) {
  try {
    const ipKey = `register:ip:${clientIp(req)}`
    const limit = isLimited(ipKey, MAX_REGISTRATIONS_PER_IP)
    if (limit.limited) {
      return NextResponse.json(
        { error: 'Too many sign-up attempts from this network. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } }
      )
    }
    hit(ipKey, REGISTER_WINDOW_MS)

    const body = await req.json().catch(() => ({}))
    const { password, role } = body ?? {}
    // Store emails lower-cased so the same address can't register twice with different casing.
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    const displayName = typeof body?.displayName === 'string' ? body.displayName.trim() : ''

    if (!email || !password || !displayName || !role) {
      return NextResponse.json(
        { error: 'Email, password, display name and role are required.' },
        { status: 400 }
      )
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 })
    }

    if (typeof password !== 'string' || password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters.' },
        { status: 400 }
      )
    }

    const validRoles = ['INVESTOR', 'FOUNDER', 'STUDENT', 'FACULTY', 'ALUMNI', 'PARTNER']
    if (!validRoles.includes(role as Role)) {
      return NextResponse.json({ error: 'Invalid role.' }, { status: 400 })
    }

    const existing = await prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
    })
    if (existing) {
      return NextResponse.json(
        { error: 'An account with this email already exists.' },
        { status: 409 }
      )
    }

    const passwordHash = await hashPassword(password)

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        roles: {
          create: {
            role: role as Role,
            isPrimary: true,
          },
        },
        profile: {
          create: {
            displayName,
          },
        },
      },
      include: {
        roles: true,
        profile: true,
      },
    })

    const session = await getSession()
    session.userId = user.id
    session.email = user.email
    session.primaryRole = role
    session.isAdmin = false
    session.isLoggedIn = true
    await session.save()

    return NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          primaryRole: role,
          displayName: user.profile?.displayName,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Register error:', error)
    return NextResponse.json({ error: 'Registration failed.' }, { status: 500 })
  }
}
