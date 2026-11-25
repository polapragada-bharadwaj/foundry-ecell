'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import BrandMark from '@/components/common/BrandMark'
import Arrow from '@/components/common/Arrow'

export default function LoginPage() {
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
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) { setError(data.error || 'Sign-in failed. Check your email and password and try again.'); return }
      router.push('/dashboard')
      router.refresh()
    } catch {
      setError('You appear to be offline. Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }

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

          <form onSubmit={handleSubmit} className="auth-form" noValidate={false}>
            <div className="field">
              <label htmlFor="email">Email</label>
              <input id="email" className="input" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@example.com" />
            </div>

            <div className="field">
              <label htmlFor="password">Password</label>
              <input id="password" className="input" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required />
            </div>

            {error && <p role="alert" className="field-error">{error}</p>}

            <button type="submit" disabled={loading} className="btn btn-primary auth-submit">
              {loading ? 'Signing in…' : <>Sign in <Arrow /></>}
            </button>
          </form>

          <p className="auth-switch">
            No account? <Link href="/register">Join the network</Link>
          </p>
        </div>
      </main>
    </div>
  )
}
