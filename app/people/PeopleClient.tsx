'use client'

import { useState } from 'react'
import Link from 'next/link'
import Navbar from '@/components/common/Navbar'
import Footer from '@/components/common/Footer'
import PageHeader from '@/components/common/PageHeader'
import { ROLE_LABELS, INTENT_LABELS, safeHref } from '@/lib/utils'

interface Person {
  id: string
  displayName: string
  bio: string
  organisation: string
  title: string
  location: string
  linkedinUrl: string
  websiteUrl: string
  roles: string[]
  primaryRole: string
}

const ROLES = ['INVESTOR', 'FOUNDER', 'STUDENT', 'FACULTY', 'ALUMNI', 'PARTNER']

export default function PeopleClient({
  people,
  initialRole,
  isLoggedIn,
  pendingWith,
  connectedWith,
}: {
  people: Person[]
  initialRole?: string
  isLoggedIn: boolean
  pendingWith: string[]
  connectedWith: string[]
}) {
  // Honour ?role= links (e.g. "Browse investors" on the dashboard); ignore unknown values.
  const [roleFilter, setRoleFilter] = useState(initialRole && ROLES.includes(initialRole) ? initialRole : '')
  const [search, setSearch] = useState('')
  const [requestingFor, setRequestingFor] = useState<string | null>(null)
  const [intent, setIntent] = useState('INTRO')
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [sentTo, setSentTo] = useState<string[]>(pendingWith)
  const [requestError, setRequestError] = useState('')

  const q = search.trim().toLowerCase()
  const filtered = people.filter(p =>
    (!roleFilter || p.roles.includes(roleFilter)) &&
    (!q || p.displayName.toLowerCase().includes(q) || p.organisation.toLowerCase().includes(q))
  )
  const isFiltered = Boolean(roleFilter || q)

  function clearFilters() {
    setRoleFilter('')
    setSearch('')
  }

  async function sendRequest(toUserId: string) {
    setSending(true)
    setRequestError('')
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toUserId, intent, message }),
      })
      if (res.ok || res.status === 409) {
        // 409 = a request already exists; treat it as sent rather than an error.
        setSentTo(prev => [...prev, toUserId])
        setRequestingFor(null)
        setMessage('')
      } else {
        const data = await res.json().catch(() => ({}))
        setRequestError(data.error || 'The request could not be sent. Check your connection and try again.')
      }
    } catch {
      setRequestError('You appear to be offline. Check your connection and try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />

      <PageHeader
        title="People"
        intro={
          isLoggedIn
            ? 'Founders, investors, faculty, alumni, students and partners in the E-Cell network. Send a request to start a conversation.'
            : <>Founders, investors, faculty, alumni, students and partners in the E-Cell network. <Link href="/login" style={{ color: 'var(--text)', fontWeight: 600 }}>Sign in</Link> to send collaboration requests.</>
        }
      />

      <div className="container page-body">
        <div className="filter-bar" role="search">
          <input
            className="input filter-search"
            type="search"
            placeholder="Search by name or organisation"
            aria-label="Search people"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <select className="input filter-select" aria-label="Filter by role" value={roleFilter} onChange={e => setRoleFilter(e.target.value)}>
            <option value="">All roles</option>
            {ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
          </select>
          <div className="filter-meta">
            <span aria-live="polite">
              {filtered.length} {filtered.length === 1 ? 'member' : 'members'}
              {isFiltered && ` of ${people.length}`}
            </span>
            {isFiltered && <button type="button" className="filter-clear" onClick={clearFilters}>Clear</button>}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <p>{people.length === 0 ? 'No public profiles yet.' : 'Nobody matches these filters.'}</p>
            {isFiltered && <button type="button" className="filter-clear" onClick={clearFilters}>Clear filters</button>}
          </div>
        ) : (
          <div style={{ '--cols': isLoggedIn ? 'minmax(0, 1fr) 200px 220px' : 'minmax(0, 1fr) 200px' } as React.CSSProperties}>
            <div className="data-head" aria-hidden="true">
              <span className="label">Member</span>
              <span className="label">Organisation</span>
              {isLoggedIn && <span className="label">Connect</span>}
            </div>
            <ul className="data-list">
              {filtered.map(person => (
                <li key={person.id} className="data-row data-row--avatar">
                  <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                    <span className="avatar" aria-hidden="true">{person.displayName[0]?.toUpperCase()}</span>
                    <div style={{ minWidth: 0 }}>
                      <h2 className="data-title">{person.displayName}</h2>
                      <p className="data-sub">
                        {[ROLE_LABELS[person.primaryRole], person.title].filter(Boolean).join(' · ')}
                      </p>
                      {person.bio && <p className="data-text">{person.bio}</p>}
                      {(person.location || person.linkedinUrl || person.websiteUrl) && (
                        <p className="data-meta" style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 16px' }}>
                          {person.location && <span>{person.location}</span>}
                          {person.linkedinUrl && (
                            <a href={safeHref(person.linkedinUrl)} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text)' }}>LinkedIn</a>
                          )}
                          {person.websiteUrl && (
                            <a href={safeHref(person.websiteUrl)} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text)' }}>Website</a>
                          )}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="data-cell">
                    {person.organisation && <><span className="data-cell-label">Organisation </span>{person.organisation}</>}
                  </div>

                  {isLoggedIn && (
                    <div className="data-cell">
                      {connectedWith.includes(person.id) ? (
                        <Link href="/network" style={{ fontSize: 14, color: 'var(--green)', fontWeight: 600 }}>Connected · view in My network</Link>
                      ) : sentTo.includes(person.id) ? (
                        <span style={{ fontSize: 14, color: 'var(--green)', fontWeight: 600 }}>Request pending</span>
                      ) : requestingFor === person.id ? (
                        <div style={{ display: 'grid', gap: 8 }}>
                          <label className="label" htmlFor={`intent-${person.id}`}>Reason</label>
                          <select id={`intent-${person.id}`} className="input filter-select" value={intent} onChange={e => setIntent(e.target.value)} style={{ flex: 'none' }}>
                            {Object.entries(INTENT_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                          </select>
                          <textarea
                            className="input"
                            aria-label="Message (optional)"
                            value={message}
                            onChange={e => setMessage(e.target.value)}
                            placeholder="A short note (optional)"
                            rows={3}
                            style={{ fontSize: 14 }}
                          />
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button className="btn btn-primary" style={{ fontSize: 13 }} disabled={sending} onClick={() => sendRequest(person.id)}>
                              {sending ? 'Sending…' : 'Send request'}
                            </button>
                            <button className="btn btn-ghost" style={{ fontSize: 13 }} onClick={() => { setRequestingFor(null); setRequestError('') }}>
                              Cancel
                            </button>
                          </div>
                          {requestError && <p role="alert" style={{ fontSize: 13, color: 'var(--red)' }}>{requestError}</p>}
                        </div>
                      ) : (
                        <button className="btn btn-ghost" style={{ fontSize: 13 }} onClick={() => { setRequestingFor(person.id); setRequestError('') }}>
                          Connect
                        </button>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <Footer />
    </div>
  )
}
