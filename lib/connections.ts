import { prisma } from '@/lib/prisma'
import { INTENT_LABELS, APPLICANT_ROLES } from '@/lib/utils'

export interface Connection {
  userId: string
  name: string
  email: string
  role: string
  title: string
  organisation: string
  location: string
  linkedinUrl: string
  websiteUrl: string
  /** How the two people connected, most recent first (e.g. "Mentorship request", "Interest in: Seed round"). */
  via: string[]
  since: string
}

/**
 * Everyone `userId` is connected with. A connection is created when the other
 * side accepts:
 *  - a collaboration request (either direction), or
 *  - an application / expression of interest (the applicant and the poster).
 * Deactivated accounts are left out. Contact details are only returned here
 * because both people have agreed to connect.
 */
export async function getConnections(userId: string): Promise<Connection[]> {
  const userInclude = { profile: true, roles: true } as const
  const me = await prisma.userRole.findMany({ where: { userId } })
  const myRole = me.find(r => r.isPrimary)?.role ?? me[0]?.role ?? ''
  // Students, faculty and alumni "apply"; founders, investors and partners "express interest".
  const applies = (role: string) => APPLICANT_ROLES.has(role)

  const [requests, myAccepted, onMyListings] = await Promise.all([
    prisma.collaborationRequest.findMany({
      where: { status: 'ACCEPTED', OR: [{ fromUserId: userId }, { toUserId: userId }] },
      include: { fromUser: { include: userInclude }, toUser: { include: userInclude } },
    }),
    // I applied / expressed interest and the poster accepted
    prisma.application.findMany({
      where: { applicantId: userId, status: 'ACCEPTED' },
      include: { opportunity: { include: { createdBy: { include: userInclude } } } },
    }),
    // Someone responded to my listing and I accepted
    prisma.application.findMany({
      where: { status: 'ACCEPTED', opportunity: { createdById: userId } },
      include: { applicant: { include: userInclude }, opportunity: true },
    }),
  ])

  type U = (typeof requests)[number]['fromUser']
  const byId = new Map<string, Connection & { at: number }>()

  function add(other: U, via: string, when: Date) {
    if (!other.isActive || other.id === userId) return
    const existing = byId.get(other.id)
    if (existing) {
      existing.via.push(via)
      if (when.getTime() < existing.at) { existing.at = when.getTime(); existing.since = when.toISOString() }
      return
    }
    byId.set(other.id, {
      userId: other.id,
      name: other.profile?.displayName ?? other.email,
      email: other.email,
      role: other.roles.find(r => r.isPrimary)?.role ?? other.roles[0]?.role ?? '',
      title: other.profile?.title ?? '',
      organisation: other.profile?.organisation ?? '',
      location: other.profile?.location ?? '',
      linkedinUrl: other.profile?.linkedinUrl ?? '',
      websiteUrl: other.profile?.websiteUrl ?? '',
      via: [via],
      since: when.toISOString(),
      at: when.getTime(),
    })
  }

  for (const r of requests) {
    const other = r.fromUserId === userId ? r.toUser : r.fromUser
    add(other, `${INTENT_LABELS[r.intent] ?? r.intent} request`, r.updatedAt)
  }
  for (const a of myAccepted) {
    const verb = applies(myRole) ? 'Applied to' : 'Interest in'
    add(a.opportunity.createdBy, `${verb}: ${a.opportunity.title}`, a.updatedAt)
  }
  for (const a of onMyListings) {
    const theirRole = a.applicant.roles.find(r => r.isPrimary)?.role ?? a.applicant.roles[0]?.role ?? ''
    const verb = applies(theirRole) ? 'Applied to your listing' : 'Interested in your listing'
    add(a.applicant, `${verb}: ${a.opportunity.title}`, a.updatedAt)
  }

  return [...byId.values()]
    .sort((x, y) => y.at - x.at)
    .map(({ at: _at, ...c }) => c) // eslint-disable-line @typescript-eslint/no-unused-vars
}

/** Just the ids, for marking "Connected" in lists. */
export async function getConnectionIds(userId: string): Promise<string[]> {
  return (await getConnections(userId)).map(c => c.userId)
}
