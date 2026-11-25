'use client'

import Link from 'next/link'
import BrandMark from '@/components/common/BrandMark'
import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'

interface User {
  id: string
  email: string
  primaryRole: string
  displayName?: string
  isAdmin: boolean
}

const SIGNED_IN_LINKS = [
  { href: '/opportunities', label: 'Opportunities', match: true },
  { href: '/dashboard', label: 'Dashboard', match: true },
  { href: '/network', label: 'My network', match: true },
  { href: '/#events', label: 'Our events', match: false },
  { href: '/#about', label: 'About E-Cell', match: false },
]

const PUBLIC_LINKS = [
  { href: '/#about', label: 'About E-Cell', match: false },
  { href: '/#events', label: 'Our events', match: false },
  { href: '/#network', label: 'Network', match: false },
]

export default function Navbar() {
  const [user, setUser] = useState<User | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => r.json())
      .then(d => setUser(d.user ?? null))
      .catch(() => setUser(null))
  }, [])

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    setUser(null)
    router.push('/')
    router.refresh()
  }

  const name = user?.displayName || user?.email?.split('@')[0] || ''

  return (
    <header style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 200,
      borderBottom: '1px solid var(--rule)',
      background: 'rgba(247,245,239,0.94)',
      backdropFilter: 'saturate(1.4) blur(12px)',
      WebkitBackdropFilter: 'saturate(1.4) blur(12px)',
    }}>
      <div className="container" style={{ height: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>

        {/* Logo */}
        <Link href="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}>
          <BrandMark height={50} priority />
          <span className="nav-brand-text" style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)', letterSpacing: '0.04em', lineHeight: 1 }}>E-CELL</span>
            <span style={{ fontSize: 11, color: 'var(--text-2)', letterSpacing: '0.08em', lineHeight: 1 }}>IIM TIRUCHIRAPPALLI</span>
          </span>
        </Link>

        {/* Centre links — only on wide screens */}
        <nav className="nav-centre" aria-label="Main">
          {/* Signed in: the app's own destinations first. "Network" (the landing
              page's join-as-a-role section) is only useful before you have an account. */}
          {(user ? SIGNED_IN_LINKS : PUBLIC_LINKS).map(l => {
            const current = l.match ? pathname === l.href || pathname.startsWith(l.href + '/') : false
            return (
              <Link key={l.href} href={l.href} className={`nav-link${current ? ' is-current' : ''}`} aria-current={current ? 'page' : undefined}>
                {l.label}
              </Link>
            )
          })}
        </nav>

        {/* Right side */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {user ? (
            <div ref={menuRef} style={{ position: 'relative' }}>
              <button
                onClick={() => setMenuOpen(v => !v)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  background: 'none',
                  border: '1px solid var(--rule-light)',
                  borderRadius: 2,
                  padding: '6px 12px',
                  cursor: 'pointer',
                  color: 'var(--text)',
                  fontSize: 12.5,
                  fontFamily: 'inherit',
                }}
              >
                <span className="avatar" aria-hidden="true" style={{ width: 24, height: 24, fontSize: 12 }}>
                  {name[0]?.toUpperCase()}
                </span>
                {name}
                <span style={{ color: 'var(--text-3)', fontSize: 10 }}>▾</span>
              </button>

              {menuOpen && (
                <div style={{
                  position: 'absolute', right: 0, top: 'calc(100% + 6px)',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--rule-light)',
                  borderRadius: 2,
                  minWidth: 176,
                  boxShadow: '0 12px 40px rgba(19,43,67,0.14)',
                  overflow: 'hidden',
                }}>
                  {[
                    { href: '/dashboard', label: 'Dashboard' },
                    { href: '/opportunities', label: 'Opportunities' },
                    { href: '/people', label: 'People' },
                    { href: '/network', label: 'My network' },
                    { href: '/profile', label: 'Edit profile' },
                  ].map(item => (
                    <Link key={item.href} href={item.href}
                      onClick={() => setMenuOpen(false)}
                      style={{
                        display: 'block', padding: '10px 16px',
                        fontSize: 13, color: 'var(--text-2)', textDecoration: 'none',
                        borderBottom: '1px solid var(--rule)',
                        transition: 'color 0.1s',
                      }}
                      onMouseEnter={e => (e.currentTarget.style.color = 'var(--text)')}
                      onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-2)')}
                    >
                      {item.label}
                    </Link>
                  ))}
                  {user.isAdmin && (
                    <Link href="/admin" onClick={() => setMenuOpen(false)}
                      style={{ display: 'block', padding: '10px 16px', fontSize: 13, color: 'var(--gold-text)', textDecoration: 'none', borderBottom: '1px solid var(--rule)' }}
                    >
                      Admin panel
                    </Link>
                  )}
                  <button onClick={logout} style={{
                    display: 'block', width: '100%', textAlign: 'left',
                    padding: '10px 16px', fontSize: 13, color: 'var(--text-3)',
                    background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                    transition: 'color 0.1s',
                  }}
                    onMouseEnter={e => (e.currentTarget.style.color = '#b2453f')}
                    onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-3)')}
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/login" className="nav-link">
                Sign in
              </Link>
              <Link href="/register" className="btn btn-primary" style={{ fontSize: 13, padding: '8px 16px' }}>
                Create an account
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
