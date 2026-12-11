import type { AuthProvider, Role } from '@prisma/client'

// ── Who may sign in, and how ──
//
// Campus roles (Students, Faculty) must use a university-managed Google
// Workspace account. Google proves that with the `hd` (hosted domain) claim,
// which a personal Google account registered with a university address does
// NOT carry, so checking the email suffix alone is not enough.
//
// External roles (Alumni, Investors, Founders, Partners) may use LinkedIn or
// any Google account, and must be approved by an admin before they get in.

function listFromEnv(name: string, fallback: string[]): string[] {
  const raw = process.env[name]
  if (!raw) return fallback
  return raw.split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
}

/** University Google Workspace domains, e.g. "iimtrichy.ac.in". Exact match, no subdomains. */
export function universityDomains(): string[] {
  return listFromEnv('UNIVERSITY_EMAIL_DOMAINS', ['iimtrichy.ac.in'])
}

/** Emails that are made admins (and approved) when they sign in. Never revokes. */
export function bootstrapAdminEmails(): string[] {
  return listFromEnv('ADMIN_EMAILS', [])
}

export const CAMPUS_ROLES: ReadonlySet<Role> = new Set<Role>(['STUDENT', 'FACULTY'])
export const SELF_SERVICE_ROLES: readonly Role[] = ['STUDENT', 'FACULTY', 'ALUMNI', 'INVESTOR', 'FOUNDER', 'PARTNER']

export function isSelfServiceRole(role: unknown): role is Role {
  return typeof role === 'string' && (SELF_SERVICE_ROLES as readonly string[]).includes(role)
}

export function emailDomain(email: string): string {
  return email.slice(email.lastIndexOf('@') + 1).toLowerCase()
}

/** A verified identity returned by a provider after the OAuth exchange. */
export interface VerifiedIdentity {
  provider: AuthProvider
  subject: string
  email: string // lower-cased, provider-verified
  name: string
  picture?: string
  /** Google Workspace domain (`hd`), only for Google. */
  hostedDomain?: string
}

/** Is this a university-managed Google Workspace account? */
export function isUniversityIdentity(id: VerifiedIdentity): boolean {
  if (id.provider !== 'GOOGLE' || !id.hostedDomain) return false
  const hd = id.hostedDomain.toLowerCase()
  return universityDomains().includes(hd) && emailDomain(id.email) === hd
}

export type SignInDecision =
  | { ok: true; approved: boolean }
  | { ok: false; error: SignInError }

export type SignInError =
  | 'campus_requires_university_google'
  | 'no_account'
  | 'account_disabled'
  | 'email_unverified'
  | 'oauth_failed'
  | 'invalid_request'
  | 'rate_limited'
  | 'provider_unavailable'

/**
 * May someone holding `role` use this identity? Checked at sign-up AND on every
 * sign-in, so a campus account can never be reached through LinkedIn or a
 * personal Google account that happens to use the same address.
 */
export function checkRoleIdentity(role: Role, id: VerifiedIdentity): SignInDecision {
  const university = isUniversityIdentity(id)
  if (CAMPUS_ROLES.has(role) && !university) {
    return { ok: false, error: 'campus_requires_university_google' }
  }
  // Campus roles, and alumni who still hold a university account, are trusted
  // by the domain. Everyone else needs an admin to approve them.
  const approved = CAMPUS_ROLES.has(role) || (role === 'ALUMNI' && university)
  return { ok: true, approved }
}

export const SIGN_IN_ERROR_MESSAGES: Record<SignInError, string> = {
  campus_requires_university_google:
    'Students and faculty must sign in with Google using their IIM Trichy email address, not LinkedIn or a personal account.',
  no_account: 'No Foundry account is linked to that sign-in yet. Choose your role to join.',
  account_disabled: 'This account has been deactivated. Contact the E-Cell team.',
  email_unverified: 'Your provider has not verified this email address. Verify it and try again.',
  oauth_failed: 'Sign-in could not be completed. Please try again.',
  invalid_request: 'That sign-in link has expired. Please start again.',
  rate_limited: 'Too many sign-in attempts. Please wait a few minutes and try again.',
  provider_unavailable: 'That sign-in option is not configured yet.',
}

// ── What each role may do ──
// Thin, named checks so route handlers read as policy rather than conditions.

export type Permission =
  | 'admin:users'          // approve, deactivate, change roles
  | 'admin:opportunities'  // review queue
  | 'opportunity:create'
  | 'directory:view'
  | 'request:send'

const POSTERS: ReadonlySet<Role> = new Set<Role>(['INVESTOR', 'FOUNDER', 'PARTNER', 'FACULTY', 'ALUMNI', 'ADMIN'])

export function can(actor: { role: Role | null; isAdmin: boolean }, permission: Permission): boolean {
  if (actor.isAdmin) return true
  switch (permission) {
    case 'admin:users':
    case 'admin:opportunities':
      return false
    case 'opportunity:create':
      return actor.role !== null && POSTERS.has(actor.role)
    case 'directory:view':
    case 'request:send':
      return actor.role !== null
  }
}
