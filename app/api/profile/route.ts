import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

export async function GET() {
  const session = await getSession()
  if (!session.isLoggedIn) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const profile = await prisma.profile.findUnique({
    where: { userId: session.userId },
  })

  return NextResponse.json({ profile })
}

export async function PUT(req: NextRequest) {
  const session = await getSession()
  if (!session.isLoggedIn) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const text = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null)
  const displayName = text(body.displayName, 120)
  if (!displayName) {
    return NextResponse.json({ error: 'Display name is required.' }, { status: 400 })
  }
  const bio = text(body.bio, 2000)
  const organisation = text(body.organisation, 200)
  const title = text(body.title, 200)
  const location = text(body.location, 200)
  const isPublic = typeof body.isPublic === 'boolean' ? body.isPublic : true

  // Links are rendered as <a href>, so only http(s) is allowed (no javascript:, data:, ...).
  const linkedinUrl = safeUrl(body.linkedinUrl, ['linkedin.com', 'www.linkedin.com', 'in.linkedin.com'])
  const websiteUrl = safeUrl(body.websiteUrl)
  if (linkedinUrl === false) return NextResponse.json({ error: 'LinkedIn URL must be a https://linkedin.com/… link.' }, { status: 400 })
  if (websiteUrl === false) return NextResponse.json({ error: 'Website must be an http(s) URL.' }, { status: 400 })

  const profile = await prisma.profile.upsert({
    where: { userId: session.userId! },
    update: { displayName, bio, organisation, title, location, linkedinUrl, websiteUrl, isPublic },
    create: { userId: session.userId!, displayName, bio, organisation, title, location, linkedinUrl, websiteUrl, isPublic },
  })

  return NextResponse.json({ profile })
}

/** null = empty, false = invalid, string = normalised URL. */
function safeUrl(v: unknown, hosts?: string[]): string | null | false {
  if (v === null || v === undefined || v === '') return null
  if (typeof v !== 'string' || v.length > 500) return false
  const raw = v.trim()
  try {
    // Accept "linkedin.com/in/x" as typed; anything with its own scheme is checked as-is.
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false
    if (hosts && !hosts.includes(u.hostname.toLowerCase())) return false
    return u.toString()
  } catch {
    return false
  }
}
