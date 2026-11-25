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

  const body = await req.json()
  const { displayName, bio, organisation, title, location, linkedinUrl, websiteUrl, isPublic } = body

  if (!displayName) {
    return NextResponse.json({ error: 'Display name is required.' }, { status: 400 })
  }

  const profile = await prisma.profile.upsert({
    where: { userId: session.userId! },
    update: { displayName, bio, organisation, title, location, linkedinUrl, websiteUrl, isPublic },
    create: { userId: session.userId!, displayName, bio, organisation, title, location, linkedinUrl, websiteUrl, isPublic },
  })

  return NextResponse.json({ profile })
}
