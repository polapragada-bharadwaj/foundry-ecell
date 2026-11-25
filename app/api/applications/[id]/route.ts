import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

// PATCH /api/applications/:id
//   - The listing's owner (or an admin) can ACCEPT or REJECT an application.
//   - The applicant can WITHDRAW their own application.
// Only PENDING applications can change state.
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session.isLoggedIn) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const body = await req.json().catch(() => null)
  const status = body?.status

  if (!['ACCEPTED', 'REJECTED', 'WITHDRAWN'].includes(status)) {
    return NextResponse.json({ error: 'Status must be ACCEPTED, REJECTED or WITHDRAWN.' }, { status: 400 })
  }

  const application = await prisma.application.findUnique({
    where: { id },
    include: { opportunity: { select: { id: true, title: true, createdById: true } } },
  })
  if (!application) return NextResponse.json({ error: 'Application not found.' }, { status: 404 })

  const isPoster = application.opportunity.createdById === session.userId || session.isAdmin
  const isApplicant = application.applicantId === session.userId

  if (status === 'WITHDRAWN' ? !isApplicant : !isPoster) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })
  }

  // Both kinds of response stay open until someone acts: an application
  // (PENDING) and an expression of interest (INTEREST).
  if (application.status !== 'PENDING' && application.status !== 'INTEREST') {
    return NextResponse.json(
      { error: `This has already been ${application.status.toLowerCase()}.` },
      { status: 409 }
    )
  }
  const kind = application.status === 'INTEREST' ? 'interest' : 'application'

  const updated = await prisma.application.update({ where: { id }, data: { status } })

  // Tell the other side what happened.
  await prisma.notification.create({
    data:
      status === 'WITHDRAWN'
        ? {
            userId: application.opportunity.createdById,
            type: 'APPLICATION_WITHDRAWN',
            message: kind === 'interest'
              ? `Someone withdrew their interest in: ${application.opportunity.title}`
              : `An applicant withdrew from: ${application.opportunity.title}`,
            relatedEntityId: application.opportunity.id,
          }
        : {
            userId: application.applicantId,
            type: 'APPLICATION_RESPONSE',
            message: status === 'ACCEPTED'
              ? `Your ${kind === 'interest' ? 'interest in' : 'application to'} "${application.opportunity.title}" was accepted. Their contact details are now in your dashboard.`
              : `Your ${kind === 'interest' ? 'interest in' : 'application to'} "${application.opportunity.title}" was declined.`,
            relatedEntityId: application.opportunity.id,
          },
  })

  return NextResponse.json({ application: updated })
}
