import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import AdminClient from './AdminClient'
import { isExpired } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  const session = await getSession()

  if (!session.isLoggedIn || !session.isAdmin) {
    redirect('/dashboard')
  }

  const [users, opportunities, pendingOpportunities, adminActions] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true, email: true, isActive: true, isApproved: true, isAdmin: true, createdAt: true, lastLoginAt: true,
        profile: { select: { displayName: true } },
        roles: { select: { role: true, isPrimary: true } },
        accounts: { select: { provider: true, hostedDomain: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.opportunity.findMany({
      include: { createdBy: { include: { profile: true, roles: true } }, _count: { select: { applications: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.opportunity.count({ where: { status: 'PENDING' } }),
    prisma.adminAction.findMany({
      include: { admin: { include: { profile: true } } },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
  ])

  return (
    <AdminClient
      currentUserId={session.userId ?? ''}
      users={users.map(u => ({
        id: u.id,
        email: u.email,
        displayName: u.profile?.displayName ?? '',
        isActive: u.isActive,
        isApproved: u.isApproved,
        isAdmin: u.isAdmin,
        roles: [...u.roles].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary)).map(r => r.role),
        createdAt: u.createdAt.toISOString(),
        lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
        signInWith: u.accounts.map(a =>
          a.provider === 'GOOGLE' ? (a.hostedDomain ? `Google · ${a.hostedDomain}` : 'Google') : 'LinkedIn'),
      }))}
      opportunities={[...opportunities]
        .sort((a, b) => Number(b.status === 'PENDING') - Number(a.status === 'PENDING'))
        .map(o => ({
        id: o.id,
        title: o.title,
        type: o.type,
        status: o.status === 'ACTIVE' && isExpired(o.deadline) ? 'EXPIRED' : o.status,
        createdBy: o.createdBy.profile?.displayName ?? o.createdBy.email,
        applicationCount: o._count.applications,
        createdAt: o.createdAt.toISOString(),
        // Everything an admin needs to review the listing before approving it
        description: o.description,
        targetRoles: o.targetRoles,
        organisation: o.organisation ?? '',
        location: o.location ?? '',
        compensation: o.compensation ?? '',
        deadline: o.deadline?.toISOString() ?? null,
        poster: {
          name: o.createdBy.profile?.displayName ?? o.createdBy.email,
          email: o.createdBy.email,
          role: o.createdBy.roles.find(r => r.isPrimary)?.role ?? o.createdBy.roles[0]?.role ?? '',
          title: o.createdBy.profile?.title ?? '',
          organisation: o.createdBy.profile?.organisation ?? '',
          linkedinUrl: o.createdBy.profile?.linkedinUrl ?? '',
          isActive: o.createdBy.isActive,
          joined: o.createdBy.createdAt.toISOString(),
        },
      }))}
      pendingCount={pendingOpportunities}
      actions={adminActions.map(a => ({
        id: a.id,
        adminName: a.admin.profile?.displayName ?? a.admin.email,
        entityType: a.entityType,
        entityId: a.entityId,
        action: a.action,
        reason: a.reason ?? '',
        createdAt: a.createdAt.toISOString(),
      }))}
    />
  )
}
