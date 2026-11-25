import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session.isLoggedIn) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const body = await req.json()
  const { status } = body

  if (!['ACCEPTED', 'REJECTED'].includes(status)) {
    return NextResponse.json({ error: 'Status must be ACCEPTED or REJECTED.' }, { status: 400 })
  }

  const request = await prisma.collaborationRequest.findUnique({ where: { id } })
  if (!request) return NextResponse.json({ error: 'Request not found.' }, { status: 404 })

  if (request.toUserId !== session.userId) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })
  }

  const updated = await prisma.collaborationRequest.update({
    where: { id },
    data: { status },
  })

  await prisma.notification.create({
    data: {
      userId: request.fromUserId,
      type: 'REQUEST_RESPONSE',
      message: status === 'ACCEPTED'
        ? 'Your collaboration request was accepted. You can now see each other’s contact details in your dashboard.'
        : 'Your collaboration request was declined.',
      relatedEntityId: id,
    },
  })

  return NextResponse.json({ request: updated })
}
