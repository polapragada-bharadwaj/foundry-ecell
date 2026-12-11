'use client'

import { useState } from 'react'
import Link from 'next/link'
import Navbar from '@/components/common/Navbar'
import Footer from '@/components/common/Footer'
import PageHeader from '@/components/common/PageHeader'
import { ROLE_LABELS, formatDate, safeHref } from '@/lib/utils'
import type { Connection } from '@/lib/connections'

const ROLES = ['INVESTOR', 'FOUNDER', 'STUDENT', 'FACULTY', 'ALUMNI', 'PARTNER']

export default function NetworkClient({ connections }: { connections: Connection[] }) {
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')

  const q = search.trim().toLowerCase()
  const filtered = connections.filter(c =>
    (!role || c.role === role) &&
    (!q || c.name.toLowerCase().includes(q) || c.organisation.toLowerCase().includes(q))
  )
  const isFiltered = Boolean(role || q)

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />

      <PageHeader
        title="My network"
        intro="People you’ve connected with through accepted requests, applications and expressions of interest. Contact details are shared both ways."
        actions={<Link href="/people" className="btn btn-ghost">Find more people</Link>}
      />

      <div className="container page-body">
        {connections.length === 0 ? (
          <div className="empty-state">
            <p>
              No connections yet. When someone accepts your collaboration request, application or interest,
              or you accept theirs, they appear here with their contact details.
            </p>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <Link href="/people" className="filter-clear">Browse people</Link>
              <Link href="/opportunities" className="filter-clear">Browse opportunities</Link>
            </div>
          </div>
        ) : (
          <>
            <div className="filter-bar" role="search">
              <input
                className="input filter-search"
                type="search"
                placeholder="Search by name or organisation"
                aria-label="Search your network"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              <select className="input filter-select" aria-label="Filter by role" value={role} onChange={e => setRole(e.target.value)}>
                <option value="">All roles</option>
                {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </select>
              <div className="filter-meta">
                <span aria-live="polite">
                  {filtered.length} {filtered.length === 1 ? 'connection' : 'connections'}
                  {isFiltered && ` of ${connections.length}`}
                </span>
                {isFiltered && <button type="button" className="filter-clear" onClick={() => { setSearch(''); setRole('') }}>Clear</button>}
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="empty-state"><p>Nobody in your network matches these filters.</p></div>
            ) : (
              <div style={{ '--cols': 'minmax(0, 1fr) 260px' } as React.CSSProperties}>
                <div className="data-head" aria-hidden="true">
                  <span className="label">Connection</span>
                  <span className="label">Contact</span>
                </div>
                <ul className="data-list">
                  {filtered.map(c => (
                    <li key={c.userId} className="data-row data-row--avatar">
                      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                        <span className="avatar" aria-hidden="true">{c.name[0]?.toUpperCase()}</span>
                        <div style={{ minWidth: 0 }}>
                          <h2 className="data-title">{c.name}</h2>
                          <p className="data-sub">
                            {[ROLE_LABELS[c.role] ?? c.role, c.title, c.organisation].filter(Boolean).join(' · ')}
                          </p>
                          <p className="data-meta">
                            Connected {formatDate(c.since)} · {c.via.join(' · ')}
                          </p>
                        </div>
                      </div>
                      <div className="data-cell" style={{ display: 'grid', gap: 4 }}>
                        <a href={`mailto:${c.email}`} style={{ color: 'var(--text)', fontWeight: 600, overflowWrap: 'anywhere' }}>{c.email}</a>
                        {safeHref(c.linkedinUrl) && <a href={safeHref(c.linkedinUrl)} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text)' }}>LinkedIn</a>}
                        {safeHref(c.websiteUrl) && <a href={safeHref(c.websiteUrl)} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text)' }}>Website</a>}
                        {c.location && <span style={{ color: 'var(--text-3)' }}>{c.location}</span>}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>

      <Footer />
    </div>
  )
}
