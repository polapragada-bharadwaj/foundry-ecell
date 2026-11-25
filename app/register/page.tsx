'use client'

import { useState } from 'react'
import Link from 'next/link'
import BrandMark from '@/components/common/BrandMark'
import Arrow from '@/components/common/Arrow'
import { useRouter } from 'next/navigation'
import { ROLE_LABELS, ROLE_DESCRIPTIONS } from '@/lib/utils'

const ROLES = ['INVESTOR', 'FOUNDER', 'STUDENT', 'FACULTY', 'ALUMNI', 'PARTNER'] as const

export default function RegisterPage() {
  const [step, setStep] = useState<1 | 2>(1)
  const [role, setRole] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, displayName, role }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Registration failed.'); return }
      router.push('/dashboard')
      router.refresh()
    } catch {
      setError('Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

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

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', borderTop: '1px solid var(--rule)', borderLeft: '1px solid var(--rule)' }}>
              {ROLES.map(r => (
                <button
                  key={r}
                  onClick={() => { setRole(r); setStep(2) }}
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

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              {[
                { label: 'Full name', key: 'name', type: 'text', value: displayName, setter: setDisplayName, placeholder: 'Your name', auto: 'name' },
                { label: 'Email', key: 'email', type: 'email', value: email, setter: setEmail, placeholder: 'you@example.com', auto: 'email' },
                { label: 'Password', key: 'password', type: 'password', value: password, setter: setPassword, placeholder: 'At least 8 characters', auto: 'new-password' },
              ].map(f => (
                <div key={f.key} className="field">
                  <label htmlFor={`reg-${f.key}`}>{f.label}</label>
                  <input
                    id={`reg-${f.key}`}
                    className="input"
                    autoComplete={f.auto}
                    type={f.type}
                    value={f.value}
                    onChange={e => f.setter(e.target.value)}
                    required
                    placeholder={f.placeholder}
                    minLength={f.key === 'password' ? 8 : undefined}
                  />
                </div>
              ))}

              {error && <p style={{ fontSize: 13, color: '#b2453f' }}>{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary"
                style={{ width: '100%', justifyContent: 'center', marginTop: 4 }}
              >
                {loading ? 'Creating account…' : 'Create account'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}
