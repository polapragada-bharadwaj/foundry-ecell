import Link from 'next/link'
import BrandMark from '@/components/common/BrandMark'
import ProviderButtons from '@/components/auth/ProviderButtons'
import { SIGN_IN_ERROR_MESSAGES, type SignInError } from '@/lib/access'

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams
  const message = error && error in SIGN_IN_ERROR_MESSAGES ? SIGN_IN_ERROR_MESSAGES[error as SignInError] : null

  return (
    <div className="auth-shell">
      {/* Brand panel: full height beside the form on desktop, a short band on top on phones */}
      <div className="inverse auth-brand">
        <Link href="/" className="auth-brand-link">
          <BrandMark height={52} onDark priority />
          <span>
            <span className="site-footer-name" style={{ display: 'block' }}>E-Cell</span>
            <span className="site-footer-sub" style={{ display: 'block' }}>IIM TIRUCHIRAPPALLI</span>
          </span>
        </Link>

        <div className="auth-brand-copy">
          <h1 className="auth-title">Welcome <em>back.</em></h1>
          <p className="auth-lead">
            Connect with investors, founders, faculty, students and industry partners across the IIM Trichy ecosystem.
          </p>
        </div>

        <p className="auth-tagline">Think · Pitch · Build · Connect</p>
      </div>

      <main className="auth-main">
        <div className="auth-form-wrap">
          <h2 className="auth-form-title">Sign in to Foundry</h2>

          <ProviderButtons mode="login" />

          {message && <p role="alert" className="field-error" style={{ marginTop: 16 }}>{message}</p>}

          <p style={{ fontSize: 13.5, color: 'var(--text-2)', lineHeight: 1.55, marginTop: 24 }}>
            Students and faculty: use Google with your IIM Trichy email address.
          </p>

          <p style={{ fontSize: 12.5, color: 'var(--text-3)', lineHeight: 1.55, marginTop: 16 }}>
            By continuing you agree to the <Link href="/terms">Terms</Link> and <Link href="/privacy">Privacy Policy</Link>.
          </p>

          <p className="auth-switch">
            No account? <Link href="/register">Join the network</Link>
          </p>
        </div>
      </main>
    </div>
  )
}
