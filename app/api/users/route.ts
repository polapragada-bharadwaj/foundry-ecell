import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { Role } from '@prisma/client'

export async function GET(req: NextRequest) {
  const session = await getSession()
  if (!session.isLoggedIn) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const roleFilter = searchParams.get('role') as Role | null
  const search = searchParams.get('search') || ''

  const users = await prisma.user.findMany({
    where: {
      isActive: true,
      isApproved: true,
      // Search and the public-profile filter live in ONE profile clause; spreading a
      // second `profile` key would overwrite isPublic and expose private profiles.
      profile: {
        isPublic: true,
        ...(search ? { displayName: { contains: search, mode: 'insensitive' } } : {}),
      },
      ...(roleFilter ? { roles: { some: { role: roleFilter } } } : {}),
    },
    include: {
      profile: true,
      roles: true,
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  })

  return NextResponse.json({
    users: users.map(u => ({
      id: u.id,
      displayName: u.profile?.displayName,
      bio: u.profile?.bio,
      organisation: u.profile?.organisation,
      title: u.profile?.title,
      location: u.profile?.location,
      linkedinUrl: u.profile?.linkedinUrl,
      websiteUrl: u.profile?.websiteUrl,
      roles: u.roles.map(r => r.role),
      primaryRole: u.roles.find(r => r.isPrimary)?.role ?? u.roles[0]?.role,
    })),
  })
}
