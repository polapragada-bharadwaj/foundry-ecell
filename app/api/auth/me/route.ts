import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  const session = await getSession()

  if (!session.isLoggedIn || !session.userId) {
    return NextResponse.json({ user: null }, { status: 401 })
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: {
      roles: true,
      profile: true,
    },
  })

  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 })
  }

  const primaryRole = user.roles.find(r => r.isPrimary)?.role ?? user.roles[0]?.role

  return NextResponse.json({
    user: {
      id: user.id,
      email: user.email,
      primaryRole,
      isAdmin: user.isAdmin,
      displayName: user.profile?.displayName,
      profile: user.profile,
      roles: user.roles.map(r => r.role),
    },
  })
}
