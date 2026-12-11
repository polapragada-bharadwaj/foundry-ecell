import { prisma } from '@/lib/prisma'
import PeopleClient from './PeopleClient'
import { getSession } from '@/lib/auth'
import { getConnectionIds } from '@/lib/connections'

export const dynamic = 'force-dynamic'

export default async function PeoplePage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>
}) {
  const { role } = await searchParams
  const session = await getSession()
  const viewerId = session.isLoggedIn ? session.userId : null

  // People the viewer already has an open request with (either direction),
  // so the Connect button can show that instead of inviting a duplicate.
  const pendingWith = viewerId
    ? (
        await prisma.collaborationRequest.findMany({
          where: { status: 'PENDING', OR: [{ fromUserId: viewerId }, { toUserId: viewerId }] },
          select: { fromUserId: true, toUserId: true },
        })
      ).map(r => (r.fromUserId === viewerId ? r.toUserId : r.fromUserId))
    : []

  const users = await prisma.user.findMany({
    where: {
      isActive: true,
      isApproved: true,
      profile: { isPublic: true },
      ...(viewerId ? { id: { not: viewerId } } : {}), // don't list yourself
    },
    include: { profile: true, roles: true },
    orderBy: { createdAt: 'desc' },
    take: 100,
  })

  return (
    <PeopleClient
      initialRole={role}
      isLoggedIn={Boolean(viewerId)}
      pendingWith={pendingWith}
      connectedWith={viewerId ? await getConnectionIds(viewerId) : []}
      people={users.map(u => ({
        id: u.id,
        displayName: u.profile?.displayName ?? u.email.split('@')[0],
        bio: u.profile?.bio ?? '',
        organisation: u.profile?.organisation ?? '',
        title: u.profile?.title ?? '',
        location: u.profile?.location ?? '',
        linkedinUrl: u.profile?.linkedinUrl ?? '',
        websiteUrl: u.profile?.websiteUrl ?? '',
        roles: u.roles.map(r => r.role),
        primaryRole: u.roles.find(r => r.isPrimary)?.role ?? u.roles[0]?.role ?? 'STUDENT',
      }))}
    />
  )
}
