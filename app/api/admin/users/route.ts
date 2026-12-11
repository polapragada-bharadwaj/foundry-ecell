import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { can } from '@/lib/access'

const ROLES = new Set<string>(Object.values(Role))

async function requireUserAdmin() {
  const session = await getSession()
  if (!session.isLoggedIn || !session.userId || !can({ role: null, isAdmin: Boolean(session.isAdmin) }, 'admin:users')) return null
  return { userId: session.userId }
}

export async function GET() {
  const session = await requireUserAdmin()
  if (!session) return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })

  // Explicit select: never send internal columns to the browser.
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      isActive: true,
      isApproved: true,
      isAdmin: true,
      createdAt: true,
      lastLoginAt: true,
      profile: { select: { displayName: true } },
      roles: { select: { role: true, isPrimary: true } },
      accounts: { select: { provider: true, hostedDomain: true } },
    },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ users })
}

type Action =
  | { action: 'approve' }
  | { action: 'reject' }
  | { action: 'setActive'; isActive: boolean }
  | { action: 'setRole'; role: Role }
  | { action: 'setAdmin'; isAdmin: boolean }

function parseAction(body: Record<string, unknown>): Action | null {
  switch (body.action) {
    case 'approve':
    case 'reject':
      return { action: body.action }
    case 'setActive':
      return typeof body.isActive === 'boolean' ? { action: 'setActive', isActive: body.isActive } : null
    case 'setRole':
      return typeof body.role === 'string' && ROLES.has(body.role) ? { action: 'setRole', role: body.role as Role } : null
    case 'setAdmin':
      return typeof body.isAdmin === 'boolean' ? { action: 'setAdmin', isAdmin: body.isAdmin } : null
    // Backwards compatible with the old { userId, isActive } payload.
    case undefined:
      return typeof body.isActive === 'boolean' ? { action: 'setActive', isActive: body.isActive } : null
    default:
      return null
  }
}

export async function PATCH(req: NextRequest) {
  const session = await requireUserAdmin()
  if (!session) return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })

  const body = await req.json().catch(() => null)
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }
  const userId = typeof body.userId === 'string' ? body.userId : ''
  const reason = typeof body.reason === 'string' ? body.reason.slice(0, 500) : undefined
  const act = parseAction(body)
  if (!userId || !act) return NextResponse.json({ error: 'userId and a valid action are required.' }, { status: 400 })

  // Admins can't lock themselves out or strip their own rights by accident.
  if (userId === session.userId && act.action !== 'approve' && act.action !== 'setRole') {
    return NextResponse.json({ error: 'You cannot change your own access.' }, { status: 400 })
  }

  const target = await prisma.user.findUnique({ where: { id: userId }, include: { roles: true } })
  if (!target) return NextResponse.json({ error: 'User not found.' }, { status: 404 })

  // Any change that reduces or alters access also ends the user's sessions.
  const revoke = { sessionVersion: { increment: 1 } }
  let auditAction: string

  switch (act.action) {
    case 'approve':
      await prisma.user.update({ where: { id: userId }, data: { isApproved: true, isActive: true } })
      auditAction = 'APPROVE'
      break
    case 'reject':
      await prisma.user.update({ where: { id: userId }, data: { isApproved: false, isActive: false, ...revoke } })
      auditAction = 'REJECT'
      break
    case 'setActive':
      await prisma.user.update({
        where: { id: userId },
        data: { isActive: act.isActive, ...(act.isActive ? {} : revoke) },
      })
      auditAction = act.isActive ? 'ACTIVATE' : 'DEACTIVATE'
      break
    case 'setRole':
      await prisma.$transaction([
        prisma.userRole.deleteMany({ where: { userId } }),
        prisma.userRole.create({ data: { userId, role: act.role, isPrimary: true } }),
        prisma.user.update({ where: { id: userId }, data: revoke }),
      ])
      auditAction = `SET_ROLE:${act.role}`
      break
    case 'setAdmin': {
      if (!act.isAdmin) {
        const admins = await prisma.user.count({ where: { isAdmin: true, isActive: true } })
        if (admins <= 1 && target.isAdmin) {
          return NextResponse.json({ error: 'There must be at least one active admin.' }, { status: 400 })
        }
      }
      await prisma.user.update({
        where: { id: userId },
        data: { isAdmin: act.isAdmin, ...(act.isAdmin ? { isApproved: true } : revoke) },
      })
      auditAction = act.isAdmin ? 'GRANT_ADMIN' : 'REVOKE_ADMIN'
      break
    }
  }

  await prisma.adminAction.create({
    data: { adminId: session.userId, entityType: 'User', entityId: userId, action: auditAction, reason },
  })

  if (act.action === 'approve' && !target.isApproved) {
    await prisma.notification.create({
      data: {
        userId,
        type: 'ACCOUNT_APPROVED',
        message: 'Your Foundry account has been approved. Welcome aboard!',
        relatedEntityId: userId,
      },
    })
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, isActive: true, isApproved: true, isAdmin: true, roles: { select: { role: true, isPrimary: true } } },
  })
  return NextResponse.json({ user })
}
