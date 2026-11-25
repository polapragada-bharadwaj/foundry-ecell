import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { OpportunityStatus, OpportunityType, Prisma, Role } from '@prisma/client'
import { ALLOWED_TYPES_BY_ROLE } from '@/lib/utils'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const session = await getSession()

  const opportunity = await prisma.opportunity.findUnique({
    where: { id },
    include: {
      createdBy: { include: { profile: true } },
      _count: { select: { applications: true } },
    },
  })

  // Only ACTIVE listings are public. Pending/draft/closed ones are visible
  // to their owner and to admins only; everyone else gets a 404.
  const canSee =
    opportunity &&
    (opportunity.status === 'ACTIVE' ||
      (session.isLoggedIn && (session.isAdmin || opportunity.createdById === session.userId)))

  if (!canSee) {
    return NextResponse.json({ error: 'Opportunity not found.' }, { status: 404 })
  }

  return NextResponse.json({ opportunity })
}

const VALID_ROLES = new Set<string>(Object.values(Role))
const VALID_TYPES = new Set<string>(Object.values(OpportunityType))
const VALID_STATUSES = new Set<string>(Object.values(OpportunityStatus))

type Parsed = { data: Prisma.OpportunityUpdateInput; contentChanged: boolean } | { error: string }

// Build the update from an explicit allow-list of fields. Anything else in the
// body (createdById, id, timestamps, ...) is ignored.
function parseUpdate(body: Record<string, unknown>): Parsed {
  const data: Prisma.OpportunityUpdateInput = {}

  for (const key of ['title', 'description'] as const) {
    if (key in body) {
      const v = body[key]
      if (typeof v !== 'string' || !v.trim()) return { error: `${key} must be a non-empty string.` }
      data[key] = v.trim()
    }
  }

  for (const key of ['organisation', 'location', 'compensation'] as const) {
    if (key in body) {
      const v = body[key]
      if (v === null || v === '') data[key] = null
      else if (typeof v === 'string') data[key] = v.trim()
      else return { error: `${key} must be a string.` }
    }
  }

  if ('deadline' in body) {
    const v = body.deadline
    if (v === null || v === '') data.deadline = null
    else {
      const d = new Date(String(v))
      if (Number.isNaN(d.getTime())) return { error: 'deadline must be a valid date.' }
      data.deadline = d
    }
  }

  if ('targetRoles' in body) {
    const v = body.targetRoles
    if (!Array.isArray(v) || !v.every(r => typeof r === 'string' && VALID_ROLES.has(r))) {
      return { error: 'targetRoles must be an array of valid roles.' }
    }
    data.targetRoles = v as Role[]
  }

  if ('type' in body) {
    if (typeof body.type !== 'string' || !VALID_TYPES.has(body.type)) return { error: 'Invalid opportunity type.' }
    data.type = body.type as OpportunityType
  }

  const contentChanged = Object.keys(data).length > 0

  if ('status' in body) {
    if (typeof body.status !== 'string' || !VALID_STATUSES.has(body.status)) return { error: 'Invalid status.' }
    data.status = body.status as OpportunityStatus
  }

  return { data, contentChanged }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session.isLoggedIn) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const opportunity = await prisma.opportunity.findUnique({ where: { id } })
  if (!opportunity) return NextResponse.json({ error: 'Not found.' }, { status: 404 })

  const isOwner = opportunity.createdById === session.userId
  if (!isOwner && !session.isAdmin) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })
  }

  const parsed = parseUpdate(body)
  if ('error' in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 })
  const { data, contentChanged } = parsed

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'No editable fields provided.' }, { status: 400 })
  }

  if (!session.isAdmin) {
    // Owners may close their own listing, but only admins can publish or
    // otherwise change status — that is what the review queue is for.
    if (data.status !== undefined && data.status !== 'CLOSED') {
      return NextResponse.json({ error: 'Only admins can change a listing\'s status.' }, { status: 403 })
    }

    // Owners can only switch to a type their role is allowed to post.
    if (data.type !== undefined) {
      const roles = await prisma.userRole.findMany({ where: { userId: session.userId } })
      const primaryRole = roles.find(r => r.isPrimary)?.role ?? roles[0]?.role
      const allowed = (primaryRole && ALLOWED_TYPES_BY_ROLE[primaryRole]) || []
      if (!allowed.includes(data.type as string)) {
        return NextResponse.json({ error: `Your role cannot post opportunities of type ${data.type}.` }, { status: 403 })
      }
    }

    // Editing the content of a published listing sends it back for review,
    // so an approved listing can't be swapped for unreviewed content.
    if (contentChanged && opportunity.status === 'ACTIVE' && data.status === undefined) {
      data.status = 'PENDING'
    }
  }

  const updated = await prisma.opportunity.update({ where: { id }, data })

  return NextResponse.json({ opportunity: updated })
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getSession()
  if (!session.isLoggedIn) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params

  const opportunity = await prisma.opportunity.findUnique({ where: { id } })
  if (!opportunity) return NextResponse.json({ error: 'Not found.' }, { status: 404 })

  if (opportunity.createdById !== session.userId && !session.isAdmin) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })
  }

  await prisma.opportunity.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
