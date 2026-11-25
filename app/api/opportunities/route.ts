import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { OpportunityType, Role } from '@prisma/client'
import { POSTER_ROLES, ALLOWED_TYPES_BY_ROLE, investmentCounterpart, openListingWhere } from '@/lib/utils'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const typeFilter = searchParams.get('type') as OpportunityType | null
  const roleFilter = searchParams.get('role') as Role | null
  const search = searchParams.get('search') || ''

  const opportunities = await prisma.opportunity.findMany({
    where: {
      ...openListingWhere(),
      ...(typeFilter ? { type: typeFilter } : {}),
      ...(roleFilter ? { targetRoles: { has: roleFilter } } : {}),
      ...(search ? { title: { contains: search, mode: 'insensitive' } } : {}),
    },
    include: {
      createdBy: { include: { profile: true } },
      _count: { select: { applications: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ opportunities })
}

export async function POST(req: NextRequest) {
  const session = await getSession()
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Resolve the user's primary role
  const userWithRoles = await prisma.user.findUnique({
    where: { id: session.userId! },
    include: { roles: true },
  })
  if (!userWithRoles) {
    return NextResponse.json({ error: 'User not found.' }, { status: 404 })
  }

  const primaryRole =
    userWithRoles.roles.find(r => r.isPrimary)?.role ??
    userWithRoles.roles[0]?.role

  // Only designated poster roles can create opportunities
  if (!session.isAdmin && (!primaryRole || !POSTER_ROLES.has(primaryRole))) {
    return NextResponse.json(
      { error: 'Your role cannot post opportunities. Only Founders, Industry Partners, Faculty and Alumni can post.' },
      { status: 403 }
    )
  }

  const body = await req.json()
  const { title, description, type, targetRoles, deadline, organisation, location, compensation } = body

  if (!title || !description || !type) {
    return NextResponse.json({ error: 'Title, description and type are required.' }, { status: 400 })
  }

  const validTypes = Object.values(OpportunityType)
  if (!validTypes.includes(type as OpportunityType)) {
    return NextResponse.json({ error: 'Invalid opportunity type.' }, { status: 400 })
  }

  // Validate that the type is allowed for this role
  const allowedForRole = session.isAdmin
    ? validTypes
    : ALLOWED_TYPES_BY_ROLE[primaryRole!] ?? []

  if (!allowedForRole.includes(type)) {
    return NextResponse.json(
      { error: `${primaryRole} accounts cannot post opportunities of type ${type}.` },
      { status: 403 }
    )
  }

  const opportunity = await prisma.opportunity.create({
    data: {
      createdById: session.userId!,
      title,
      description,
      type: type as OpportunityType,
      // An Investment listing always faces the other side of the deal:
      // a founder's ask goes to investors, an investor's call goes to founders.
      targetRoles: (type === 'INVESTMENT' && !session.isAdmin && investmentCounterpart(primaryRole)
        ? [investmentCounterpart(primaryRole)]
        : Array.isArray(targetRoles) ? targetRoles : []) as Role[],
      status: session.isAdmin ? 'ACTIVE' : 'PENDING',
      deadline: deadline ? new Date(deadline) : null,
      organisation,
      location,
      compensation,
    },
  })

  return NextResponse.json({ opportunity }, { status: 201 })
}
