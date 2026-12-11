import { clsx, type ClassValue } from 'clsx'

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs)
}

export const ROLE_LABELS: Record<string, string> = {
  INVESTOR: 'VC / Investor',
  FOUNDER: 'Founder / Entrepreneur',
  STUDENT: 'Student',
  FACULTY: 'Faculty',
  ALUMNI: 'Alumni',
  PARTNER: 'Industry Partner',
  ADMIN: 'Administrator',
}

export const ROLE_DESCRIPTIONS: Record<string, string> = {
  INVESTOR: 'Discover promising ventures, review founder profiles and request a pitch conversation.',
  FOUNDER: 'Find capital, collaborators, student talent and expert guidance to move your venture forward.',
  STUDENT: 'Find live projects, internships, startup teams, mentors and practical experience.',
  FACULTY: 'Apply expertise to industry challenges, research, mentoring and student projects.',
  ALUMNI: 'Mentor, share expertise, meet founders and contribute to the next generation.',
  PARTNER: 'Bring business challenges, meet talent and explore research or ecosystem partnerships.',
}

export const OPPORTUNITY_TYPE_LABELS: Record<string, string> = {
  INTERNSHIP: 'Internship',
  PROJECT: 'Live Project',
  INVESTMENT: 'Investment Opportunity',
  MENTORSHIP: 'Mentorship',
  COLLABORATION: 'Collaboration',
  CHALLENGE: 'Business Challenge',
  TALK: 'Guest Talk / Session',
  JOB: 'Job Opening',
  EVENT: 'Event',
  NETWORKING: 'Networking',
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

// Which roles are allowed to CREATE opportunities
export const POSTER_ROLES = new Set(['INVESTOR', 'FOUNDER', 'PARTNER', 'FACULTY', 'ALUMNI', 'ADMIN'])

// Which opportunity types each posting role is allowed to create
export const ALLOWED_TYPES_BY_ROLE: Record<string, string[]> = {
  // Investors post funding calls ("we're backing X"), office hours and talks
  INVESTOR: ['INVESTMENT', 'MENTORSHIP', 'TALK'],
  FOUNDER:  ['INVESTMENT', 'INTERNSHIP', 'PROJECT', 'COLLABORATION', 'TALK'],
  PARTNER:  ['CHALLENGE', 'PROJECT', 'COLLABORATION', 'TALK'],
  FACULTY:  ['MENTORSHIP', 'TALK', 'COLLABORATION'],
  ALUMNI:   ['MENTORSHIP', 'TALK'],
  ADMIN:    ['INTERNSHIP', 'PROJECT', 'INVESTMENT', 'MENTORSHIP', 'COLLABORATION', 'CHALLENGE', 'TALK', 'JOB'],
}

// Which roles are allowed to APPLY to opportunities
// (everyone except those whose purpose is to post)
export const APPLICANT_ROLES = new Set(['STUDENT', 'FACULTY', 'ALUMNI'])

// Which opportunity types a STUDENT can apply to
export const STUDENT_APPLICABLE_TYPES = new Set([
  'INTERNSHIP', 'PROJECT', 'MENTORSHIP', 'CHALLENGE', 'TALK',
])

// Single source of truth for "can this role apply to this opportunity?".
// Used by both the detail page (to show the Apply button) and the apply API
// (to enforce it), so the two can never disagree.
export function canRoleApply(
  role: string | null | undefined,
  opportunity: { type: string; targetRoles: string[] }
): boolean {
  if (!role || !APPLICANT_ROLES.has(role)) return false
  const named = opportunity.targetRoles.includes(role)
  const open = opportunity.targetRoles.length === 0
  // A listing that names your role is always open to you, whatever its type.
  if (named) return true
  if (!open) return false
  // Open to everyone: Investment listings are a founder/investor matter, and
  // students stick to the types built for them.
  if (opportunity.type === 'INVESTMENT') return false
  if (role === 'STUDENT' && !STUDENT_APPLICABLE_TYPES.has(opportunity.type)) return false
  return true
}

// Human-readable labels for status values (never show raw enum values in the UI)
export const STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Draft',
  PENDING: 'Pending review',
  ACTIVE: 'Open',
  CLOSED: 'Closed',
  ACCEPTED: 'Accepted',
  REJECTED: 'Declined',
  WITHDRAWN: 'Withdrawn',
  INTEREST: 'Interested',
  EXPIRED: 'Expired',
}

export const INTENT_LABELS: Record<string, string> = {
  INTRO: 'Introduction',
  COLLABORATION: 'Collaboration',
  MENTORSHIP: 'Mentorship',
  INVESTMENT: 'Investment',
  PITCH: 'Pitch',
  TALENT: 'Talent',
  OTHER: 'Other',
}

// ── "Express interest" instead of "apply" ──
// Founders, investors and partners don't apply to things, but they can respond
// to a listing with "express interest":
//  - on Investment listings: a founder's funding ask is answered by investors,
//    an investor's funding call by founders;
//  - on any other listing that names their role (e.g. a guest talk "open to
//    Founders" -> a founder volunteers to speak) or is open to everyone.
// The one rule across both functions: if a listing names your role you can
// respond; if it's open to everyone you can too, except that Investment
// listings stay with founders/investors and students keep their type limits.
export const INTEREST_ROLES = new Set(['INVESTOR', 'FOUNDER', 'PARTNER'])

/** The role on the other side of an Investment listing posted by `posterRole`. */
export function investmentCounterpart(posterRole: string | null | undefined): string | null {
  if (posterRole === 'FOUNDER') return 'INVESTOR'
  if (posterRole === 'INVESTOR') return 'FOUNDER'
  return null
}

export function canExpressInterest(
  role: string | null | undefined,
  opportunity: { type: string; targetRoles: string[] }
): boolean {
  if (!role || !INTEREST_ROLES.has(role)) return false
  const named = opportunity.targetRoles.includes(role)
  const open = opportunity.targetRoles.length === 0
  // A listing that names your role is always open to you, whatever its type.
  if (named) return true
  if (!open) return false
  // Open to everyone: partners stay out of Investment listings unless named.
  if (opportunity.type === 'INVESTMENT') return role !== 'PARTNER'
  return true
}

// ── Listing lifecycle ──
/** Midnight today; a listing whose deadline is before this has expired. */
export function startOfToday(): Date {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

export function isExpired(deadline: Date | string | null | undefined): boolean {
  return Boolean(deadline) && new Date(deadline as string) < startOfToday()
}

/** Open = approved by an admin, not closed, and not past its deadline. */
export function isOpen(opportunity: { status: string; deadline: Date | string | null }): boolean {
  return opportunity.status === 'ACTIVE' && !isExpired(opportunity.deadline)
}

/** Prisma `where` fragment for listings that are open right now. */
export function openListingWhere() {
  return {
    status: 'ACTIVE' as const,
    OR: [{ deadline: null }, { deadline: { gte: startOfToday() } }],
  }
}

/** Display status: an ACTIVE listing past its deadline reads as "Expired". */
export function displayStatus(opportunity: { status: string; deadline: Date | string | null }): string {
  return opportunity.status === 'ACTIVE' && isExpired(opportunity.deadline) ? 'EXPIRED' : opportunity.status
}

/** Only http(s) links reach an href; anything else (javascript:, data:) renders as no link. */
export function safeHref(url: string | null | undefined): string | undefined {
  if (!url) return undefined
  try {
    const u = new URL(url)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : undefined
  } catch {
    return undefined
  }
}
