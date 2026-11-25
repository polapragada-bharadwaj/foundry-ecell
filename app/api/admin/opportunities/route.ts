import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { OpportunityStatus } from '@prisma/client'

export async function GET() {
  const session = await getSession()
  if (!session.isLoggedIn || !session.isAdmin) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })
  }

  const opportunities = await prisma.opportunity.findMany({
    include: {
      createdBy: { include: { profile: true } },
      _count: { select: { applications: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ opportunities })
}

export async function PATCH(req: NextRequest) {
  const session = await getSession()
  if (!session.isLoggedIn || !session.isAdmin) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })
  }

  const body = await req.json()
  const { opportunityId, status, reason } = body

  if (!opportunityId || !status) {
    return NextResponse.json({ error: 'opportunityId and status required.' }, { status: 400 })
  }

  const validStatuses = Object.values(OpportunityStatus)
  if (!validStatuses.includes(status as OpportunityStatus)) {
    return NextResponse.json({ error: 'Invalid status.' }, { status: 400 })
  }

  const before = await prisma.opportunity.findUnique({ where: { id: opportunityId } })
  if (!before) return NextResponse.json({ error: 'Opportunity not found.' }, { status: 404 })

  const updated = await prisma.opportunity.update({
    where: { id: opportunityId },
    data: { status: status as OpportunityStatus },
  })

  // Tell the poster what the E-Cell team decided.
  if (before.status !== status && before.createdById !== session.userId) {
    const message =
      status === 'ACTIVE' && before.status === 'PENDING' ? `Your listing "${before.title}" was approved and is now live.` :
      status === 'ACTIVE' ? `Your listing "${before.title}" was reopened by the E-Cell team.` :
      status === 'CLOSED' && before.status === 'PENDING' ? `Your listing "${before.title}" was not approved${reason ? `: ${reason}` : '.'}` :
      status === 'CLOSED' ? `Your listing "${before.title}" was closed by the E-Cell team${reason ? `: ${reason}` : '.'}` :
      `Your listing "${before.title}" was moved to ${String(status).toLowerCase()}.`
    await prisma.notification.create({
      data: { userId: before.createdById, type: 'LISTING_STATUS', message, relatedEntityId: opportunityId },
    })
  }

  await prisma.adminAction.create({
    data: {
      adminId: session.userId!,
      entityType: 'Opportunity',
      entityId: opportunityId,
      action: status === 'CLOSED' && before.status === 'PENDING' ? 'DECLINED' : status,
      reason,
    },
  })

  return NextResponse.json({ opportunity: updated })
}
