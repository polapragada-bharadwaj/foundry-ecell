import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import DashboardClient from './DashboardClient'
import { getConnections } from '@/lib/connections'
import { POSTER_ROLES, openListingWhere, isExpired } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export default async function DashboardPage() {
  const session = await getSession()

  if (!session.isLoggedIn) {
    redirect('/login')
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: {
      profile: true,
      roles: true,
    },
  })

  if (!user) redirect('/login')

  const primaryRole = user.roles.find(r => r.isPrimary)?.role ?? user.roles[0]?.role ?? 'STUDENT'

  // Fetch role-relevant opportunities: ones aimed at this role, plus ones
  // left open to everyone (empty targetRoles). Skip the user's own listings.
  const opportunities = await prisma.opportunity.findMany({
    where: {
      AND: [
        openListingWhere(), // approved, not closed, not past deadline
        { OR: [{ targetRoles: { has: primaryRole } }, { targetRoles: { isEmpty: true } }] },
      ],
      createdById: { not: user.id },
    },
    include: {
      createdBy: { include: { profile: true } },
      _count: { select: { applications: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 6,
  })

  // Requests: everything still pending, plus connections that were accepted
  // (an accepted request is where contact details are shared).
  const requests = await prisma.collaborationRequest.findMany({
    where: {
      OR: [{ fromUserId: user.id }, { toUserId: user.id }],
      status: { in: ['PENDING', 'ACCEPTED'] },
    },
    include: {
      fromUser: { include: { profile: true } },
      toUser: { include: { profile: true } },
    },
    orderBy: { updatedAt: 'desc' },
    take: 30,
  })

  // Fetch my applications
  const applications = await prisma.application.findMany({
    where: { applicantId: user.id },
    include: { opportunity: { include: { createdBy: { include: { profile: true } } } } },
    orderBy: { createdAt: 'desc' },
    take: 30,
  })

  // Listings this user posted, with their applicants (posters only)
  const canPost = user.isAdmin || POSTER_ROLES.has(primaryRole)
  const myListings = canPost
    ? await prisma.opportunity.findMany({
        where: { createdById: user.id },
        include: {
          applications: {
            include: { applicant: { include: { profile: true, roles: true } } },
            orderBy: { createdAt: 'desc' },
          },
        },
        orderBy: { createdAt: 'desc' },
      })
    : []

  // People this user is connected with (accepted requests / applications / interest)
  const connections = await getConnections(user.id)

  // Notifications count
  const unreadCount = await prisma.notification.count({
    where: { userId: user.id, isRead: false },
  })

  return (
    <DashboardClient
      user={{
        id: user.id,
        email: user.email,
        primaryRole,
        isAdmin: user.isAdmin,
        displayName: user.profile?.displayName ?? '',
        bio: user.profile?.bio ?? '',
        organisation: user.profile?.organisation ?? '',
        title: user.profile?.title ?? '',
      }}
      opportunities={opportunities.map(o => ({
        id: o.id,
        title: o.title,
        description: o.description,
        type: o.type,
        targetRoles: o.targetRoles,
        organisation: o.organisation ?? '',
        location: o.location ?? '',
        deadline: o.deadline?.toISOString() ?? null,
        createdBy: o.createdBy.profile?.displayName ?? o.createdBy.email,
        applicationCount: o._count.applications,
      }))}
      requests={requests.map(r => {
        // Contact details of the OTHER person, shared only once the request is accepted.
        const other = r.fromUserId === user.id ? r.toUser : r.fromUser
        const shared = r.status === 'ACCEPTED'
        return {
        id: r.id,
        fromUserId: r.fromUserId,
        fromName: r.fromUser.profile?.displayName ?? r.fromUser.email,
        toName: r.toUser.profile?.displayName ?? r.toUser.email,
        contactEmail: shared ? other.email : '',
        contactLinkedin: shared ? other.profile?.linkedinUrl ?? '' : '',
        intent: r.intent,
        message: r.message ?? '',
        status: r.status,
        createdAt: r.createdAt.toISOString(),
      }})}
      applications={applications.map(a => ({
        id: a.id,
        opportunityTitle: a.opportunity.title,
        opportunityId: a.opportunityId,
        status: a.status,
        createdAt: a.createdAt.toISOString(),
        posterName: a.opportunity.createdBy.profile?.displayName ?? a.opportunity.createdBy.email,
        // The poster's contact details are shared once they accept.
        posterEmail: a.status === 'ACCEPTED' ? a.opportunity.createdBy.email : '',
        posterLinkedin: a.status === 'ACCEPTED' ? a.opportunity.createdBy.profile?.linkedinUrl ?? '' : '',
      }))}
      myListings={myListings.map(o => ({
        id: o.id,
        title: o.title,
        type: o.type,
        status: o.status === 'ACTIVE' && isExpired(o.deadline) ? 'EXPIRED' : o.status,
        createdAt: o.createdAt.toISOString(),
        applicants: o.applications.map(a => ({
          id: a.id,
          status: a.status,
          coverNote: a.coverNote ?? '',
          createdAt: a.createdAt.toISOString(),
          name: a.applicant.profile?.displayName ?? a.applicant.email,
          email: a.applicant.email,
          title: a.applicant.profile?.title ?? '',
          organisation: a.applicant.profile?.organisation ?? '',
          linkedinUrl: a.applicant.profile?.linkedinUrl ?? '',
          role: a.applicant.roles.find(r => r.isPrimary)?.role ?? a.applicant.roles[0]?.role ?? '',
        })),
      }))}
      network={{
        count: connections.length,
        recent: connections.slice(0, 5).map(c => ({ userId: c.userId, name: c.name, role: c.role, organisation: c.organisation, since: c.since })),
      }}
      unreadCount={unreadCount}
    />
  )
}
