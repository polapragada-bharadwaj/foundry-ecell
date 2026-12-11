'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import BrandMark from '@/components/common/BrandMark'
import Arrow from '@/components/common/Arrow'
import ProviderButtons from '@/components/auth/ProviderButtons'
import { ROLE_LABELS, ROLE_DESCRIPTIONS } from '@/lib/utils'
import { SIGN_IN_ERROR_MESSAGES, type SignInError } from '@/lib/access'

const ROLES = ['INVESTOR', 'FOUNDER', 'STUDENT', 'FACULTY', 'ALUMNI', 'PARTNER'] as const
// Must match CAMPUS_ROLES in lib/access.ts (enforced server-side).
const CAMPUS = new Set(['STUDENT', 'FACULTY'])

export default function RegisterPage() {
  const [step, setStep] = useState<1 | 2>(1)
  const [role, setRole] = useState('')
  const [error, setError] = useState('')

  // Errors come back from the OAuth callback as ?error=<code>.
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('error')
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of the URL on mount
    if (code && code in SIGN_IN_ERROR_MESSAGES) setError(SIGN_IN_ERROR_MESSAGES[code as SignInError])
  }, [])

  const campus = CAMPUS.has(role)

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)', padding: '0 0 80px' }}>

      {/* Top bar */}
      <div style={{ borderBottom: '1px solid var(--rule)', padding: '0 32px', height: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}>
          <BrandMark height={40} priority />
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)', letterSpacing: '0.04em' }}>E-CELL · Foundry</span>
        </Link>
        <Link href="/login" className="nav-link" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          Already have an account? Sign in <Arrow size={12} />
        </Link>
      </div>

      <div className="container" style={{ paddingTop: 64 }}>

        {step === 1 && (
          <div className="fade-up">
            <h1 className="page-title" style={{ marginBottom: 12 }}>
              What brings you<br /><em>to Foundry?</em>
            </h1>
            <p className="page-intro" style={{ marginBottom: 48 }}>
              Choose the role that best describes you. Each journey is tailored to your goals.
            </p>

            {error && <p role="alert" style={{ fontSize: 13.5, color: '#b2453f', marginTop: -32, marginBottom: 32 }}>{error}</p>}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', borderTop: '1px solid var(--rule)', borderLeft: '1px solid var(--rule)' }}>
              {ROLES.map(r => (
                <button
                  key={r}
                  onClick={() => { setRole(r); setError(''); setStep(2) }}
                  style={{
                    textAlign: 'left',
                    padding: '28px 24px',
                    background: 'transparent',
                    // Each cell draws its right/bottom rule; the grid draws top/left.
                    // Works for any column count, unlike index-based borders.
                    border: 'none',
                    borderRight: '1px solid var(--rule)',
                    borderBottom: '1px solid var(--rule)',
                    cursor: 'pointer',
                    color: 'var(--text)',
                    fontFamily: 'inherit',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--bg-raised)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: '-0.01em', marginBottom: 8 }}>{ROLE_LABELS[r]}</div>
                  <div style={{ fontSize: 14.5, color: 'var(--text-2)', lineHeight: 1.55 }}>{ROLE_DESCRIPTIONS[r]}</div>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14, fontWeight: 600, color: 'var(--gold-text)', marginTop: 16 }}>
                    Join as {ROLE_LABELS[r].split('/')[0].trim()} <Arrow size={12} />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="fade-up" style={{ maxWidth: 480 }}>
            <button type="button" onClick={() => setStep(1)} className="page-back" style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', font: 'inherit', fontSize: 13.5 }}>
              <Arrow direction="left" size={13} /> Choose a different role
            </button>

            <h1 className="page-title" style={{ marginBottom: 8 }}>Create your account</h1>
            <p className="page-intro" style={{ marginTop: 0, marginBottom: 36 }}>Joining as {ROLE_LABELS[role]}</p>

            <ProviderButtons
              mode="signup"
              role={role}
              providers={campus ? ['google'] : ['google', 'linkedin']}
              googleLabel={campus ? 'Continue with IIM Trichy Google' : 'Continue with Google'}
            />

            <p style={{ fontSize: 13.5, color: 'var(--text-2)', lineHeight: 1.55, marginTop: 20 }}>
              {campus
                ? 'Use your IIM Trichy email address. Personal Gmail and LinkedIn accounts can’t be used for student or faculty access.'
                : 'Your account will be reviewed by the E-Cell team before you can use Foundry. We’ll notify you once it’s approved.'}
            </p>

            {error && <p role="alert" style={{ fontSize: 13, color: '#b2453f', marginTop: 16 }}>{error}</p>}
          </div>
        )}
      </div>
    </div>
  )
}
