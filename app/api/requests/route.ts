import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { RequestIntent } from '@prisma/client'

export async function GET() {
  const session = await getSession()
  if (!session.isLoggedIn) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const [sent, received] = await Promise.all([
    prisma.collaborationRequest.findMany({
      where: { fromUserId: session.userId },
      include: { toUser: { include: { profile: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.collaborationRequest.findMany({
      where: { toUserId: session.userId },
      include: { fromUser: { include: { profile: true } } },
      orderBy: { createdAt: 'desc' },
    }),
  ])

  return NextResponse.json({ sent, received })
}

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session.isLoggedIn) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => ({}))
  const { toUserId, intent } = body ?? {}
  const message = typeof body?.message === 'string' ? body.message : undefined

  if (!toUserId || !intent) {
    return NextResponse.json({ error: 'Recipient and intent are required.' }, { status: 400 })
  }

  if (toUserId === session.userId) {
    return NextResponse.json({ error: 'Cannot send a request to yourself.' }, { status: 400 })
  }

  const validIntents = Object.values(RequestIntent)
  if (!validIntents.includes(intent as RequestIntent)) {
    return NextResponse.json({ error: 'Invalid intent.' }, { status: 400 })
  }

  const target = await prisma.user.findUnique({ where: { id: toUserId } })
  if (!target || !target.isActive || !target.isApproved) return NextResponse.json({ error: 'User not found.' }, { status: 404 })

  // One open request per pair at a time, in either direction.
  const pending = await prisma.collaborationRequest.findFirst({
    where: {
      status: 'PENDING',
      OR: [
        { fromUserId: session.userId, toUserId },
        { fromUserId: toUserId, toUserId: session.userId },
      ],
    },
  })
  if (pending) {
    const error =
      pending.fromUserId === session.userId
        ? 'You already have a pending request with this person.'
        : 'This person has already sent you a request — respond to it from your dashboard.'
    return NextResponse.json({ error }, { status: 409 })
  }

  const request = await prisma.collaborationRequest.create({
    data: {
      fromUserId: session.userId!,
      toUserId,
      intent: intent as RequestIntent,
      message,
    },
  })

  await prisma.notification.create({
    data: {
      userId: toUserId,
      type: 'COLLAB_REQUEST',
      message: `You have a new collaboration request.`,
      relatedEntityId: request.id,
    },
  })

  return NextResponse.json({ request }, { status: 201 })
}
