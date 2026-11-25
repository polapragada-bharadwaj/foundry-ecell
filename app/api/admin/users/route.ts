import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

export async function GET() {
  const session = await getSession()
  if (!session.isLoggedIn || !session.isAdmin) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })
  }

  const users = await prisma.user.findMany({
    include: { profile: true, roles: true },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ users })
}

export async function PATCH(req: NextRequest) {
  const session = await getSession()
  if (!session.isLoggedIn || !session.isAdmin) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })
  }

  const body = await req.json()
  const { userId, isActive, reason } = body

  if (!userId) return NextResponse.json({ error: 'userId required.' }, { status: 400 })

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { isActive },
  })

  await prisma.adminAction.create({
    data: {
      adminId: session.userId!,
      entityType: 'User',
      entityId: userId,
      action: isActive ? 'ACTIVATE' : 'DEACTIVATE',
      reason,
    },
  })

  return NextResponse.json({ user: updated })
}
