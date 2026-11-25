import { prisma } from '@/lib/prisma'
import OpportunitiesClient from './OpportunitiesClient'
import { getSession } from '@/lib/auth'
import { POSTER_ROLES, openListingWhere } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export default async function OpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; role?: string }>
}) {
  const { type, role } = await searchParams

  // Only offer "Post an opportunity" to people who can actually post.
  const session = await getSession()
  let canPost = false
  if (session.isLoggedIn && session.userId) {
    if (session.isAdmin) canPost = true
    else {
      const roles = await prisma.userRole.findMany({ where: { userId: session.userId } })
      const primary = roles.find(r => r.isPrimary)?.role ?? roles[0]?.role
      canPost = Boolean(primary && POSTER_ROLES.has(primary))
    }
  }

  const opportunities = await prisma.opportunity.findMany({
    where: openListingWhere(), // approved, not closed, not past deadline
    include: {
      createdBy: { include: { profile: true } },
      _count: { select: { applications: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  return (
    <OpportunitiesClient
      initialType={type}
      canPost={canPost}
      initialRole={role}
      opportunities={opportunities.map(o => ({
        id: o.id,
        title: o.title,
        description: o.description,
        type: o.type,
        targetRoles: o.targetRoles,
        organisation: o.organisation ?? '',
        location: o.location ?? '',
        compensation: o.compensation ?? '',
        deadline: o.deadline?.toISOString() ?? null,
        createdBy: o.createdBy.profile?.displayName ?? o.createdBy.email,
        applicationCount: o._count.applications,
        createdAt: o.createdAt.toISOString(),
      }))}
    />
  )
}
