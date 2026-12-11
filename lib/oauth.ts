import { createHash, randomBytes } from 'node:crypto'
import { sealData, unsealData } from 'iron-session'
import type { AuthProvider, Role } from '@prisma/client'
import type { VerifiedIdentity } from '@/lib/access'

// OpenID Connect authorization-code flow for Google and LinkedIn.
//
// The ID token comes straight from the provider's token endpoint over TLS,
// which OIDC Core §3.1.3.7 accepts in place of a signature check. We still
// validate issuer, audience, expiry and nonce, plus state (CSRF) and PKCE
// (Google). No tokens are stored; we only keep the verified identity.

type ProviderSlug = 'google' | 'linkedin'

interface ProviderConfig {
  id: AuthProvider
  authorizeUrl: string
  tokenUrl: string
  issuers: string[]
  scope: string
  pkce: boolean
  clientId?: string
  clientSecret?: string
}

const PROVIDERS: Record<ProviderSlug, ProviderConfig> = {
  google: {
    id: 'GOOGLE',
    authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    issuers: ['https://accounts.google.com', 'accounts.google.com'],
    scope: 'openid email profile',
    pkce: true,
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
  },
  linkedin: {
    id: 'LINKEDIN',
    authorizeUrl: 'https://www.linkedin.com/oauth/v2/authorization',
    tokenUrl: 'https://www.linkedin.com/oauth/v2/accessToken',
    issuers: ['https://www.linkedin.com/oauth', 'https://www.linkedin.com'],
    scope: 'openid profile email',
    pkce: false, // LinkedIn web apps use a client secret; PKCE is for native apps
    clientId: process.env.LINKEDIN_CLIENT_ID,
    clientSecret: process.env.LINKEDIN_CLIENT_SECRET,
  },
}

export function getProvider(slug: string): (ProviderConfig & { slug: ProviderSlug }) | null {
  if (slug !== 'google' && slug !== 'linkedin') return null
  const p = PROVIDERS[slug]
  if (!p.clientId || !p.clientSecret) return null
  return { ...p, slug }
}

/** Public base URL. Never derived from the Host header, which a client controls. */
export function appUrl(fallbackOrigin: string): string {
  const configured = process.env.APP_URL?.replace(/\/+$/, '')
  if (configured) return configured
  if (process.env.NODE_ENV === 'production') throw new Error('APP_URL must be set in production.')
  return fallbackOrigin
}

export function callbackUrl(base: string, slug: ProviderSlug) {
  return `${base}/api/auth/callback/${slug}`
}

// ── Short-lived, sealed state cookie that ties the callback to this browser ──

export const OAUTH_COOKIE = 'foundry-oauth'
export const OAUTH_COOKIE_MAX_AGE = 10 * 60

export interface OAuthState {
  provider: ProviderSlug
  state: string
  nonce: string
  verifier?: string
  mode: 'login' | 'signup'
  role?: Role
}

const b64url = (buf: Buffer) => buf.toString('base64url')
const random = () => b64url(randomBytes(32))

export async function beginAuthorization(opts: {
  provider: ProviderConfig & { slug: ProviderSlug }
  redirectUri: string
  mode: 'login' | 'signup'
  role?: Role
  hostedDomainHint?: string
}): Promise<{ url: string; cookie: string }> {
  const { provider } = opts
  const st: OAuthState = {
    provider: provider.slug,
    state: random(),
    nonce: random(),
    mode: opts.mode,
    role: opts.role,
  }

  const params = new URLSearchParams({
    client_id: provider.clientId!,
    redirect_uri: opts.redirectUri,
    response_type: 'code',
    scope: provider.scope,
    state: st.state,
    nonce: st.nonce,
  })
  if (provider.pkce) {
    st.verifier = random()
    params.set('code_challenge', b64url(createHash('sha256').update(st.verifier).digest()))
    params.set('code_challenge_method', 'S256')
  }
  if (provider.id === 'GOOGLE') {
    params.set('prompt', 'select_account')
    // Only a hint for Google's account chooser; the real check is on the `hd` claim.
    if (opts.hostedDomainHint) params.set('hd', opts.hostedDomainHint)
  }

  const cookie = await sealData(st, { password: process.env.SESSION_SECRET!, ttl: OAUTH_COOKIE_MAX_AGE })
  return { url: `${provider.authorizeUrl}?${params}`, cookie }
}

export async function readState(sealed: string | undefined): Promise<OAuthState | null> {
  if (!sealed) return null
  try {
    const st = await unsealData<OAuthState>(sealed, { password: process.env.SESSION_SECRET!, ttl: OAUTH_COOKIE_MAX_AGE })
    return st?.state ? st : null
  } catch {
    return null
  }
}

function decodeJwtPayload(jwt: string): Record<string, unknown> | null {
  const part = jwt.split('.')[1]
  if (!part) return null
  try {
    return JSON.parse(Buffer.from(part, 'base64url').toString('utf8'))
  } catch {
    return null
  }
}

export class OAuthError extends Error {
  constructor(public code: 'oauth_failed' | 'email_unverified', message: string) {
    super(message)
  }
}

/** Exchange the code and return a verified identity, or throw OAuthError. */
export async function completeAuthorization(opts: {
  provider: ProviderConfig & { slug: ProviderSlug }
  code: string
  redirectUri: string
  st: OAuthState
}): Promise<VerifiedIdentity> {
  const { provider, code, st } = opts

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: opts.redirectUri,
    client_id: provider.clientId!,
    client_secret: provider.clientSecret!,
  })
  if (provider.pkce && st.verifier) body.set('code_verifier', st.verifier)

  const res = await fetch(provider.tokenUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body,
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) throw new OAuthError('oauth_failed', `token endpoint returned ${res.status}`)
  const tokens = (await res.json()) as { id_token?: string }
  if (!tokens.id_token) throw new OAuthError('oauth_failed', 'no id_token in token response')

  const claims = decodeJwtPayload(tokens.id_token)
  if (!claims) throw new OAuthError('oauth_failed', 'malformed id_token')

  const now = Math.floor(Date.now() / 1000)
  const aud = claims.aud
  const audOk = aud === provider.clientId || (Array.isArray(aud) && aud.includes(provider.clientId))
  if (!provider.issuers.includes(String(claims.iss))) throw new OAuthError('oauth_failed', 'bad issuer')
  if (!audOk) throw new OAuthError('oauth_failed', 'bad audience')
  if (typeof claims.exp !== 'number' || claims.exp < now - 60) throw new OAuthError('oauth_failed', 'expired id_token')
  if (claims.nonce !== st.nonce) throw new OAuthError('oauth_failed', 'nonce mismatch')
  if (typeof claims.sub !== 'string' || !claims.sub) throw new OAuthError('oauth_failed', 'missing sub')

  const email = typeof claims.email === 'string' ? claims.email.trim().toLowerCase() : ''
  const verified = claims.email_verified === true || claims.email_verified === 'true'
  if (!email || !verified) throw new OAuthError('email_unverified', 'email missing or unverified')

  const name =
    (typeof claims.name === 'string' && claims.name.trim()) ||
    [claims.given_name, claims.family_name].filter(v => typeof v === 'string').join(' ').trim() ||
    email.split('@')[0]

  return {
    provider: provider.id,
    subject: claims.sub,
    email,
    name: name.slice(0, 120),
    picture: typeof claims.picture === 'string' && claims.picture.startsWith('https://') ? claims.picture : undefined,
    hostedDomain: provider.id === 'GOOGLE' && typeof claims.hd === 'string' ? claims.hd.toLowerCase() : undefined,
  }
}
