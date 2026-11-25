import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { canRoleApply, canExpressInterest, isOpen } from '@/lib/utils'

// POST /api/opportunities/:id/apply
// One endpoint for both ways of responding to a listing:
//  - "Apply" (students, faculty, alumni) creates a PENDING application.
//  - "Express interest" (investors on founders' Investment listings, founders on
//    investors' Investment listings) creates an INTEREST application.
// The poster then accepts or declines either kind from their dashboard.
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { id: opportunityId } = await params
  const body = await req.json().catch(() => ({}))
  const coverNote = typeof body?.coverNote === 'string' && body.coverNote.trim() ? body.coverNote.trim() : undefined

  const userWithRoles = await prisma.user.findUnique({
    where: { id: session.userId! },
    include: { roles: true, profile: true },
  })
  if (!userWithRoles) {
    return NextResponse.json({ error: 'User not found.' }, { status: 404 })
  }
  const primaryRole = userWithRoles.roles.find(r => r.isPrimary)?.role ?? userWithRoles.roles[0]?.role

  const opportunity = await prisma.opportunity.findUnique({ where: { id: opportunityId } })
  if (!opportunity) {
    return NextResponse.json({ error: 'Opportunity not found.' }, { status: 404 })
  }
  if (opportunity.createdById === session.userId) {
    return NextResponse.json({ error: 'You can’t respond to your own listing.' }, { status: 400 })
  }
  if (!isOpen(opportunity)) {
    return NextResponse.json(
      { error: opportunity.status === 'ACTIVE' ? 'This listing has passed its deadline.' : 'This listing is not open.' },
      { status: 409 }
    )
  }

  const interest = canExpressInterest(primaryRole, opportunity)
  if (!interest && !canRoleApply(primaryRole, opportunity)) {
    return NextResponse.json(
      { error: 'Your role is not eligible to respond to this listing. Send a collaboration request to the poster instead.' },
      { status: 403 }
    )
  }

  const existing = await prisma.application.findUnique({
    where: { opportunityId_applicantId: { opportunityId, applicantId: session.userId! } },
  })
  if (existing) {
    return NextResponse.json(
      { error: interest ? 'You have already expressed interest.' : 'You have already applied.' },
      { status: 409 }
    )
  }

  const application = await prisma.application.create({
    data: {
      opportunityId,
      applicantId: session.userId!,
      coverNote,
      status: interest ? 'INTEREST' : 'PENDING',
    },
  })

  const who = userWithRoles.profile?.displayName ?? userWithRoles.email
  await prisma.notification.create({
    data: {
      userId: opportunity.createdById,
      type: interest ? 'INTEREST' : 'APPLICATION',
      message: interest
        ? `${who} expressed interest in your listing: ${opportunity.title}`
        : `${who} applied to your listing: ${opportunity.title}`,
      relatedEntityId: opportunityId,
    },
  })

  return NextResponse.json({ application }, { status: 201 })
}
