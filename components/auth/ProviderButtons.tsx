import Arrow from '@/components/common/Arrow'

// Plain <a> on purpose: these hit a route handler that redirects to the
// provider, so they must be full navigations, never client-side or prefetched.

type Mode = { mode: 'login' } | { mode: 'signup'; role: string }

function href(provider: 'google' | 'linkedin', m: Mode) {
  const q = new URLSearchParams({ mode: m.mode, ...(m.mode === 'signup' ? { role: m.role } : {}) })
  return `/api/auth/oauth/${provider}?${q}`
}

export default function ProviderButtons({
  providers = ['google', 'linkedin'],
  googleLabel = 'Continue with Google',
  ...mode
}: Mode & { providers?: Array<'google' | 'linkedin'>; googleLabel?: string }) {
  return (
    <div className="auth-form">
      {providers.includes('google') && (
        <a href={href('google', mode)} className="btn btn-primary auth-submit" style={{ justifyContent: 'center' }}>
          {googleLabel} <Arrow />
        </a>
      )}
      {providers.includes('linkedin') && (
        <a href={href('linkedin', mode)} className="btn btn-ghost auth-submit" style={{ justifyContent: 'center' }}>
          Continue with LinkedIn <Arrow />
        </a>
      )}
    </div>
  )
}
