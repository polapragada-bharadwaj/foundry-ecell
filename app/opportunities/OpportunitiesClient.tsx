'use client'

import { useState } from 'react'
import Link from 'next/link'
import Navbar from '@/components/common/Navbar'
import Footer from '@/components/common/Footer'
import PageHeader from '@/components/common/PageHeader'
import { OPPORTUNITY_TYPE_LABELS, ROLE_LABELS, formatDate } from '@/lib/utils'

interface Opportunity {
  id: string
  title: string
  description: string
  type: string
  targetRoles: string[]
  organisation: string
  location: string
  compensation: string
  deadline: string | null
  createdBy: string
  applicationCount: number
  createdAt: string
}

const TYPES = Object.keys(OPPORTUNITY_TYPE_LABELS)
const ROLES = ['INVESTOR', 'FOUNDER', 'STUDENT', 'FACULTY', 'ALUMNI', 'PARTNER']

export default function OpportunitiesClient({
  opportunities,
  initialType,
  initialRole,
  canPost,
}: {
  opportunities: Opportunity[]
  initialType?: string
  initialRole?: string
  canPost: boolean
}) {
  // Honour ?type= / ?role= links (e.g. from dashboard shortcuts); ignore unknown values.
  const [typeFilter, setTypeFilter] = useState(initialType && TYPES.includes(initialType) ? initialType : '')
  const [roleFilter, setRoleFilter] = useState(initialRole && ROLES.includes(initialRole) ? initialRole : '')
  const [search, setSearch] = useState('')

  const q = search.trim().toLowerCase()
  const filtered = opportunities.filter(o =>
    (!typeFilter || o.type === typeFilter) &&
    (!roleFilter || o.targetRoles.includes(roleFilter)) &&
    (!q || o.title.toLowerCase().includes(q) || o.description.toLowerCase().includes(q) || o.organisation.toLowerCase().includes(q))
  )
  const isFiltered = Boolean(typeFilter || roleFilter || q)

  function clearFilters() {
    setTypeFilter('')
    setRoleFilter('')
    setSearch('')
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />

      <PageHeader
        title="Opportunities"
        intro="Internships, live projects, mentorship, talks and investment calls posted by the E-Cell network."
        actions={canPost ? <Link href="/opportunities/new" className="btn btn-primary">Post an opportunity</Link> : undefined}
      />

      <div className="container page-body">
        <div className="filter-bar" role="search">
          <input
            className="input filter-search"
            type="search"
            placeholder="Search by title, organisation or keyword"
            aria-label="Search opportunities"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <select className="input filter-select" aria-label="Filter by type" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
            <option value="">All types</option>
            {TYPES.map(t => <option key={t} value={t}>{OPPORTUNITY_TYPE_LABELS[t]}</option>)}
          </select>
          <select className="input filter-select" aria-label="Filter by role" value={roleFilter} onChange={e => setRoleFilter(e.target.value)}>
            <option value="">All roles</option>
            {ROLES.map(r => <option key={r} value={r}>For {ROLE_LABELS[r]}</option>)}
          </select>
          <div className="filter-meta">
            <span aria-live="polite">
              {filtered.length} {filtered.length === 1 ? 'listing' : 'listings'}
              {isFiltered && ` of ${opportunities.length}`}
            </span>
            {isFiltered && <button type="button" className="filter-clear" onClick={clearFilters}>Clear</button>}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <p>
              {opportunities.length === 0
                ? 'No opportunities are open right now. New listings appear here once the E-Cell team approves them.'
                : 'Nothing matches these filters.'}
            </p>
            {isFiltered && <button type="button" className="filter-clear" onClick={clearFilters}>Clear filters</button>}
          </div>
        ) : (
          <div style={{ '--cols': 'minmax(0, 1fr) 200px 140px' } as React.CSSProperties}>
            <div className="data-head" aria-hidden="true">
              <span className="label">Listing</span>
              <span className="label">Organisation</span>
              <span className="label">Deadline</span>
            </div>
            <ul className="data-list">
              {filtered.map(opp => (
                <li key={opp.id}>
                  <Link href={`/opportunities/${opp.id}`} className="data-row">
                    <div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                        <span className="tag tag-gold">{OPPORTUNITY_TYPE_LABELS[opp.type] ?? opp.type}</span>
                        {opp.targetRoles.length > 0 && (
                          <span style={{ fontSize: 13, color: 'var(--text-3)' }}>
                            For {opp.targetRoles.map(r => ROLE_LABELS[r]?.split('/')[0]?.trim()).join(', ')}
                          </span>
                        )}
                      </div>
                      <h2 className="data-title">{opp.title}</h2>
                      <p className="data-text">
                        {opp.description.slice(0, 140)}{opp.description.length > 140 ? '…' : ''}
                      </p>
                      <p className="data-meta">
                        {[
                          opp.location,
                          opp.compensation,
                          `${opp.applicationCount} ${opp.applicationCount === 1 ? 'application' : 'applications'}`,
                        ].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    <div className="data-cell">
                      <span className="data-cell-label">By </span>{opp.organisation || opp.createdBy}
                    </div>
                    <div className="data-cell">
                      <span className="data-cell-label">Deadline </span>{opp.deadline ? formatDate(opp.deadline) : 'Rolling'}
                    </div>
                  </Link>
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
