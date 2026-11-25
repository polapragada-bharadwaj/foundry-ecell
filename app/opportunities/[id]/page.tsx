import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import OpportunityDetailClient from './OpportunityDetailClient'
import { canRoleApply, canExpressInterest, isOpen, isExpired } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export default async function OpportunityDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const session = await getSession()

  const opportunity = await prisma.opportunity.findUnique({
    where: { id },
    include: {
      createdBy: { include: { profile: true } },
      _count: { select: { applications: true } },
    },
  })

  if (!opportunity) notFound()

  // Only ACTIVE listings are public; owners and admins can still preview theirs.
  const isOwner = session.isLoggedIn && opportunity.createdById === session.userId
  if (opportunity.status !== 'ACTIVE' && !isOwner && !(session.isLoggedIn && session.isAdmin)) {
    notFound()
  }

  // Resolve viewer's primary role
  let viewerRole: string | null = null
  let hasApplied = false
  let canApply = false
  let canInterest = false
  let myResponseStatus: string | null = null
  const open = isOpen(opportunity)

  if (session.isLoggedIn && session.userId) {
    const viewer = await prisma.user.findUnique({
      where: { id: session.userId },
      include: { roles: true },
    })
    viewerRole =
      viewer?.roles.find(r => r.isPrimary)?.role ??
      viewer?.roles[0]?.role ??
      null

    // Can this viewer respond? (same rules the apply API enforces)
    const notOwner = opportunity.createdById !== session.userId
    canInterest = open && notOwner && canExpressInterest(viewerRole, opportunity)
    canApply = open && notOwner && !canInterest && canRoleApply(viewerRole, opportunity)

    {
      const existing = await prisma.application.findUnique({
        where: {
          opportunityId_applicantId: {
            opportunityId: id,
            applicantId: session.userId!,
          },
        },
      })
      hasApplied = !!existing
      myResponseStatus = existing?.status ?? null
    }
  }

  return (
    <OpportunityDetailClient
      opportunity={{
        id: opportunity.id,
        title: opportunity.title,
        description: opportunity.description,
        type: opportunity.type,
        targetRoles: opportunity.targetRoles,
        status: opportunity.status,
        organisation: opportunity.organisation ?? '',
        location: opportunity.location ?? '',
        compensation: opportunity.compensation ?? '',
        deadline: opportunity.deadline?.toISOString() ?? null,
        createdBy: opportunity.createdBy.profile?.displayName ?? opportunity.createdBy.email,
        createdById: opportunity.createdById,
        applicationCount: opportunity._count.applications,
        createdAt: opportunity.createdAt.toISOString(),
      }}
      isLoggedIn={session.isLoggedIn ?? false}
      currentUserId={session.userId ?? null}
      viewerRole={viewerRole}
      canApply={canApply}
      canInterest={canInterest}
      viewerIsAdmin={Boolean(session.isLoggedIn && session.isAdmin)}
      isOpen={open}
      isExpired={opportunity.status === 'ACTIVE' && isExpired(opportunity.deadline)}
      myResponseStatus={myResponseStatus}
      hasApplied={hasApplied}
    />
  )
}
