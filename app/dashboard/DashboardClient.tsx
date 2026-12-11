'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Navbar from '@/components/common/Navbar'
import Footer from '@/components/common/Footer'
import Arrow from '@/components/common/Arrow'
import { ROLE_LABELS, OPPORTUNITY_TYPE_LABELS, STATUS_LABELS, INTENT_LABELS, formatDate, POSTER_ROLES, APPLICANT_ROLES, INTEREST_ROLES, safeHref } from '@/lib/utils'

interface DashboardProps {
  user: {
    id: string
    email: string
    primaryRole: string
    isAdmin: boolean
    displayName: string
    bio: string
    organisation: string
    title: string
  }
  opportunities: Array<{
    id: string
    title: string
    description: string
    type: string
    targetRoles: string[]
    organisation: string
    location: string
    deadline: string | null
    createdBy: string
    applicationCount: number
  }>
  requests: Array<{
    id: string
    fromUserId: string
    fromName: string
    toName: string
    contactEmail: string
    contactLinkedin: string
    intent: string
    message: string
    status: string
    createdAt: string
  }>
  applications: Array<{
    id: string
    opportunityTitle: string
    opportunityId: string
    status: string
    createdAt: string
    posterName: string
    posterEmail: string
    posterLinkedin: string
  }>
  myListings: Array<{
    id: string
    title: string
    type: string
    status: string
    createdAt: string
    applicants: Array<{
      id: string
      status: string
      coverNote: string
      createdAt: string
      name: string
      email: string
      title: string
      organisation: string
      linkedinUrl: string
      role: string
    }>
  }>
  network: { count: number; recent: Array<{ userId: string; name: string; role: string; organisation: string; since: string }> }
  unreadCount: number
}

const ROLE_ACTIONS: Record<string, Array<{ label: string; href: string }>> = {
  INVESTOR: [
    { label: 'Browse ventures seeking investment', href: '/opportunities?type=INVESTMENT' },
    { label: 'Review founder profiles', href: '/people?role=FOUNDER' },
    { label: 'Post a funding call for founders', href: '/opportunities/new' },
  ],
  FOUNDER: [
    { label: 'Post an internship or project', href: '/opportunities/new' },
    { label: 'Post an investment opportunity', href: '/opportunities/new' },
    { label: 'Browse investor funding calls', href: '/opportunities?type=INVESTMENT' },
  ],
  STUDENT: [
    { label: 'Browse internships and live projects', href: '/opportunities?type=INTERNSHIP' },
    { label: 'Find a mentor', href: '/opportunities?type=MENTORSHIP' },
    { label: 'Connect with founders', href: '/people?role=FOUNDER' },
  ],
  FACULTY: [
    { label: 'Post a mentorship session', href: '/opportunities/new' },
    { label: 'Browse industry challenges', href: '/opportunities?type=CHALLENGE' },
    { label: 'Connect with alumni', href: '/people?role=ALUMNI' },
  ],
  ALUMNI: [
    { label: 'Offer mentorship to students', href: '/opportunities/new' },
    { label: 'Offer to give a guest talk', href: '/opportunities/new' },
    { label: 'Browse student ventures', href: '/people?role=STUDENT' },
  ],
  PARTNER: [
    { label: 'Post a business challenge', href: '/opportunities/new' },
    { label: 'Find student talent', href: '/people?role=STUDENT' },
    { label: 'Explore faculty research', href: '/people?role=FACULTY' },
  ],
}

const STATUS_COLOR: Record<string, string> = {
  PENDING: 'var(--gold-text)',
  ACCEPTED: '#1f7a4d',
  REJECTED: '#b2453f',
  WITHDRAWN: 'var(--text-3)',
  INTEREST: 'var(--gold-text)',
  EXPIRED: 'var(--text-3)',
  ACTIVE: '#1f7a4d',
  CLOSED: 'var(--text-3)',
  DRAFT: 'var(--text-3)',
}

type Tab = 'overview' | 'opportunities' | 'listings' | 'applications' | 'requests' | 'people'

export default function DashboardClient({ user, opportunities, requests, applications, myListings, network, unreadCount }: DashboardProps) {
  const [tab, setTab] = useState<Tab>('overview')
  const router = useRouter()

  const incomingRequests = requests.filter(r => r.status === 'PENDING' && r.fromUserId !== user.id)
  const sentRequests = requests.filter(r => r.status === 'PENDING' && r.fromUserId === user.id)
  const connections = requests.filter(r => r.status === 'ACCEPTED')
  const canPost = user.isAdmin || POSTER_ROLES.has(user.primaryRole)
  const canApply = APPLICANT_ROLES.has(user.primaryRole)
  const canInterest = INTEREST_ROLES.has(user.primaryRole)
  const awaiting = (st: string) => st === 'PENDING' || st === 'INTEREST'
  const pendingApplicants = myListings.reduce((n, l) => n + l.applicants.filter(a => awaiting(a.status)).length, 0)
  const [busy, setBusy] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')
  const actions = ROLE_ACTIONS[user.primaryRole] ?? ROLE_ACTIONS.STUDENT

  const tabs: Array<{ key: Tab; label: string; count?: number }> = [
    { key: 'overview', label: 'Overview' },
    { key: 'opportunities', label: 'Opportunities', count: opportunities.length || undefined },
    ...(canPost ? [{ key: 'listings' as Tab, label: 'My listings', count: pendingApplicants || undefined }] : []),
    ...(canApply || canInterest ? [{ key: 'applications' as Tab, label: canApply ? 'Applications' : 'My interests', count: applications.length || undefined }] : []),
    { key: 'requests', label: 'Requests', count: incomingRequests.length || undefined },
    { key: 'people', label: 'My network', count: network.count || undefined },
  ]

  // Shared PATCH helper: shows the API's error instead of failing silently.
  async function patch(url: string, status: string, key: string) {
    setBusy(key)
    setActionError('')
    try {
      const res = await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setActionError(data.error || 'Something went wrong. Please try again.')
      }
      router.refresh()
    } catch {
      setActionError('Network error. Please try again.')
    } finally {
      setBusy(null)
    }
  }

  const respondToRequest = (id: string, status: 'ACCEPTED' | 'REJECTED') => patch(`/api/requests/${id}`, status, id)
  const closeListing = (id: string) => {
    if (window.confirm('Close this listing? It will stop accepting responses and leave the public list.')) {
      patch(`/api/opportunities/${id}`, 'CLOSED', id)
    }
  }
  const respondToApplication = (id: string, status: 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN') =>
    patch(`/api/applications/${id}`, status, id)

  const name = user.displayName || user.email.split('@')[0]

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />

      <div className="app-shell" style={{ paddingTop: 60, display: 'flex', minHeight: 'calc(100vh - 60px)' }}>

        {/* ── Sidebar ── */}
        <aside style={{
          width: 220, flexShrink: 0,
          borderRight: '1px solid var(--rule)',
          position: 'sticky', top: 60,
          height: 'calc(100vh - 60px)',
          overflowY: 'auto',
          display: 'flex', flexDirection: 'column',
        }}>
          {/* Identity block */}
          <div style={{ padding: '32px 20px 24px', borderBottom: '1px solid var(--rule)' }}>
            <span className="avatar" aria-hidden="true" style={{ marginBottom: 12 }}>
              {name[0]?.toUpperCase()}
            </span>
            <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 2 }}>{name}</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-2)' }}>
              {ROLE_LABELS[user.primaryRole]}
            </div>
            {user.organisation && (
              <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 3 }}>{user.organisation}</div>
            )}
          </div>

          {/* Nav */}
          <nav style={{ padding: '16px 0', flex: 1 }}>
            {tabs.map(t => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`sidenav-item${tab === t.key ? ' active' : ''}`}
              >
                <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>{t.label}</span>
                  {t.count !== undefined && (
                    <span style={{ fontSize: 12, background: 'var(--bg-surface)', border: '1px solid var(--rule-light)', borderRadius: 2, padding: '1px 7px', color: 'var(--text-3)' }}>
                      {t.count}
                    </span>
                  )}
                </span>
              </button>
            ))}
          </nav>

          {/* Footer links */}
          <div style={{ borderTop: '1px solid var(--rule)', padding: '12px 0' }}>
            <Link href="/profile" className="sidenav-item">Edit profile</Link>
            {canPost && <Link href="/opportunities/new" className="sidenav-item" style={{ color: 'var(--gold-text)' }}>+ Post opportunity</Link>}
            {user.isAdmin && <Link href="/admin" className="sidenav-item" style={{ color: 'var(--gold-text)' }}>Admin panel</Link>}
          </div>
        </aside>

        {/* ── Main ── */}
        <main style={{ flex: 1, padding: '48px 56px', maxWidth: 900 }}>

          {actionError && (
            <div role="alert" style={{ marginBottom: 24, padding: '12px 16px', borderRadius: 2, background: '#fbe9e7', color: '#b2453f', fontSize: 13 }}>
              {actionError}
            </div>
          )}

          {/* ── OVERVIEW ── */}
          {tab === 'overview' && (
            <div className="fade-up">
              <h1 style={{ fontSize: 'clamp(24px, 3vw, 34px)', fontWeight: 700, letterSpacing: '-0.025em', marginBottom: 6 }}>
                Move your venture forward.
              </h1>
              <p style={{ fontSize: 13.5, color: 'var(--text-2)', marginBottom: 48 }}>
                A focused space to find the right people, explore relevant opportunities and manage every collaboration.
              </p>

              {/* Stats */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1, border: '1px solid var(--rule)', marginBottom: 56 }}>
                {[
                  { n: opportunities.length, l: 'Relevant listings' },
                  { n: incomingRequests.length + sentRequests.length, l: 'Open requests' },
                  { n: unreadCount, l: 'Notifications' },
                ].map((s, i) => (
                  <div key={s.l} style={{
                    padding: '28px 24px',
                    borderRight: i < 2 ? '1px solid var(--rule)' : 'none',
                  }}>
                    <div className="stat-num">{s.n}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 6 }}>{s.l}</div>
                  </div>
                ))}
              </div>

              {/* Ways to engage */}
              <div style={{ marginBottom: 56 }}>
                <p className="label" style={{ marginBottom: 24 }}>Ways to engage</p>
                <div className="row-list">
                  {actions.map((a, i) => (
                    <Link key={i} href={a.href} style={{ textDecoration: 'none', color: 'inherit' }}>
                      <div className="row-item hover-row" style={{ cursor: 'pointer' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: 14 }}>{a.label}</span>
                          <span style={{ color: 'var(--text-3)', display: 'inline-flex' }}><Arrow /></span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Recommended opportunities */}
              {opportunities.length > 0 && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 24 }}>
                    <p className="label">Recommended listings</p>
                    <button onClick={() => setTab('opportunities')} style={{ background: 'none', border: 'none', fontSize: 12, color: 'var(--gold-text)', cursor: 'pointer', fontFamily: 'inherit' }}>
                      See all
                    </button>
                  </div>
                  <div className="row-list">
                    {opportunities.slice(0, 4).map(opp => (
                      <OppRow key={opp.id} opp={opp} />
                    ))}
                  </div>
                </div>
              )}

              {opportunities.length === 0 && (
                <div style={{ padding: '48px 0', borderTop: '1px solid var(--rule)' }}>
                  <p style={{ fontSize: 14, color: 'var(--text-2)', marginBottom: 16 }}>
                    No listings for your role yet.
                  </p>
                  <Link href={canPost ? '/opportunities/new' : '/opportunities'} style={{ fontSize: 13, color: 'var(--gold-text)', textDecoration: 'none' }}>
                    {canPost ? 'Post an opportunity' : 'Browse all opportunities'}
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* ── OPPORTUNITIES ── */}
          {tab === 'opportunities' && (
            <div className="fade-up">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 40 }}>
                <div>
                  <h2 style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em' }}>
                    Listings relevant to your role
                  </h2>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <Link href="/opportunities" className="btn btn-ghost" style={{ fontSize: 12 }}>Browse all</Link>
                  {canPost && <Link href="/opportunities/new" className="btn btn-primary" style={{ fontSize: 12 }}>+ Post</Link>}
                </div>
              </div>

              {opportunities.length === 0 ? (
                <p style={{ fontSize: 14, color: 'var(--text-2)', padding: '40px 0', borderTop: '1px solid var(--rule)' }}>
                  No opportunities for your role yet.
                </p>
              ) : (
                <div className="row-list">
                  {opportunities.map(opp => (
                    <OppRow key={opp.id} opp={opp} showViewBtn />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── APPLICATIONS ── */}
          {tab === 'applications' && (canApply || canInterest) && (
            <div className="fade-up">
              <h2 style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em', marginBottom: 40 }}>
                {canApply ? 'Your applications' : 'Listings you’re interested in'}
              </h2>

              {applications.length === 0 ? (
                <div style={{ padding: '40px 0', borderTop: '1px solid var(--rule)' }}>
                  <p style={{ fontSize: 14, color: 'var(--text-2)', marginBottom: 16 }}>
                    {canApply ? 'You haven’t applied to anything yet.' : 'You haven’t expressed interest in any listing yet.'}
                  </p>
                  <button onClick={() => setTab('opportunities')} style={{ background: 'none', border: 'none', fontSize: 13, color: 'var(--gold-text)', cursor: 'pointer', fontFamily: 'inherit' }}>
                    Browse opportunities
                  </button>
                </div>
              ) : (
                <div className="row-list">
                  {applications.map(app => (
                    <div key={app.id} className="row-item">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <Link href={`/opportunities/${app.opportunityId}`} style={{ fontSize: 14, color: 'var(--text)', textDecoration: 'none', fontWeight: 500 }}>
                            {app.opportunityTitle}
                          </Link>
                          <div style={{ fontSize: 13, color: 'var(--text-3)', marginTop: 4 }}>
                            {app.status === 'INTEREST' ? 'Interest sent' : 'Applied'} {formatDate(app.createdAt)} · posted by {app.posterName}
                          </div>
                          {app.posterEmail && (
                            <div style={{ fontSize: 14, marginTop: 8 }}>
                              Contact {app.posterName}:{' '}
                              <a href={`mailto:${app.posterEmail}`} style={{ color: 'var(--text)', fontWeight: 600 }}>{app.posterEmail}</a>
                              {app.posterLinkedin && <> · <a href={app.posterLinkedin} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text)', fontWeight: 600 }}>LinkedIn</a></>}
                            </div>
                          )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <StatusPill status={app.status} />
                          {awaiting(app.status) && (
                            <button className="btn btn-ghost" style={{ fontSize: 11, padding: '6px 12px' }} disabled={busy === app.id}
                              onClick={() => respondToApplication(app.id, 'WITHDRAWN')}>
                              {busy === app.id ? '…' : 'Withdraw'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── MY LISTINGS (posters) ── */}
          {tab === 'listings' && canPost && (
            <div className="fade-up">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 40 }}>
                <div>
                  <h2 style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em' }}>
                    {pendingApplicants > 0 ? `${pendingApplicants} applicant${pendingApplicants !== 1 ? 's' : ''} awaiting a response` : 'Your listings and applicants'}
                  </h2>
                </div>
                <Link href="/opportunities/new" className="btn btn-primary" style={{ fontSize: 12 }}>+ Post</Link>
              </div>

              {myListings.length === 0 ? (
                <div style={{ padding: '40px 0', borderTop: '1px solid var(--rule)' }}>
                  <p style={{ fontSize: 14, color: 'var(--text-2)', marginBottom: 16 }}>You haven&apos;t posted anything yet.</p>
                  <Link href="/opportunities/new" style={{ fontSize: 13, color: 'var(--gold-text)', textDecoration: 'none' }}>Post an opportunity</Link>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  {myListings.map(listing => (
                    <section key={listing.id} style={{ background: 'var(--bg-surface)', border: '1px solid var(--rule)', borderRadius: 2, padding: '20px 24px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, marginBottom: 4 }}>
                        <div>
                          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                            <span className="tag">{OPPORTUNITY_TYPE_LABELS[listing.type] ?? listing.type}</span>
                            <StatusPill status={listing.status} />
                          </div>
                          <Link href={`/opportunities/${listing.id}`} style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)', textDecoration: 'none' }}>
                            {listing.title}
                          </Link>
                          <div style={{ fontSize: 13, color: 'var(--text-3)', marginTop: 4 }}>
                            Posted {formatDate(listing.createdAt)} · {listing.applicants.length} {listing.applicants.length === 1 ? 'response' : 'responses'}
                            {listing.status === 'PENDING' && ' · Waiting for E-Cell approval'}
                            {listing.status === 'EXPIRED' && ' · Closed automatically after its deadline'}
                          </div>
                        </div>
                        {listing.status === 'ACTIVE' && (
                          <button className="btn btn-ghost" style={{ fontSize: 12, color: 'var(--red)', flexShrink: 0 }} disabled={busy === listing.id}
                            onClick={() => closeListing(listing.id)}>
                            {busy === listing.id ? 'Closing…' : 'Close listing'}
                          </button>
                        )}
                      </div>

                      {listing.applicants.length > 0 && (
                        <div style={{ marginTop: 16 }}>
                          {listing.applicants.map(a => (
                            <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, padding: '14px 0', borderTop: '1px solid var(--rule)' }}>
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: 14, fontWeight: 600 }}>
                                  {a.name}
                                  <span style={{ fontSize: 12, fontWeight: 400, color: 'var(--text-2)' }}>
                                    {' '}· {ROLE_LABELS[a.role] ?? a.role}{a.title ? ` · ${a.title}` : ''}{a.organisation ? `, ${a.organisation}` : ''}
                                  </span>
                                </div>
                                <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2 }}>
                                  {a.status === 'INTEREST' ? 'Interested' : 'Applied'} {formatDate(a.createdAt)} ·{' '}
                                  <a href={`mailto:${a.email}`} style={{ color: 'var(--gold-text)', textDecoration: 'none' }}>{a.email}</a>
                                  {safeHref(a.linkedinUrl) && <> · <a href={safeHref(a.linkedinUrl)} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--gold-text)', textDecoration: 'none' }}>LinkedIn</a></>}
                                </div>
                                {a.coverNote && (
                                  <p style={{ fontSize: 13, color: 'var(--text-2)', marginTop: 8, fontStyle: 'italic', whiteSpace: 'pre-wrap' }}>&ldquo;{a.coverNote}&rdquo;</p>
                                )}
                              </div>
                              <div style={{ display: 'flex', gap: 8, flexShrink: 0, alignItems: 'center' }}>
                                {awaiting(a.status) ? (
                                  <>
                                    <button className="btn btn-primary" style={{ fontSize: 12 }} disabled={busy === a.id} onClick={() => respondToApplication(a.id, 'ACCEPTED')}>
                                      {a.status === 'INTEREST' ? 'Connect' : 'Accept'}
                                    </button>
                                    <button className="btn btn-ghost" style={{ fontSize: 12 }} disabled={busy === a.id} onClick={() => respondToApplication(a.id, 'REJECTED')}>Decline</button>
                                  </>
                                ) : (
                                  <StatusPill status={a.status} />
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ── REQUESTS ── */}
          {tab === 'requests' && (
            <div className="fade-up">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 40 }}>
                <div>
                  <h2 style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em' }}>
                    {incomingRequests.length > 0 ? `${incomingRequests.length} incoming` : 'No incoming requests'}
                  </h2>
                </div>
                <Link href="/people" className="btn btn-primary" style={{ fontSize: 12 }}>Find people</Link>
              </div>

              {incomingRequests.length > 0 && (
                <div style={{ marginBottom: 48 }}>
                  <p className="label" style={{ marginBottom: 20 }}>Incoming</p>
                  <div className="row-list">
                    {incomingRequests.map(r => (
                      <div key={r.id} className="row-item">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
                          <div>
                            <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 4 }}>{r.fromName}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-2)' }}>
                              {INTENT_LABELS[r.intent] ?? r.intent} · {formatDate(r.createdAt)}
                            </div>
                            {r.message && (
                              <div style={{ fontSize: 13, color: 'var(--text-2)', marginTop: 8, fontStyle: 'italic' }}>
                                &ldquo;{r.message}&rdquo;
                              </div>
                            )}
                          </div>
                          <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                            <button className="btn btn-primary" style={{ fontSize: 12 }} disabled={busy === r.id} onClick={() => respondToRequest(r.id, 'ACCEPTED')}>Accept</button>
                            <button className="btn btn-ghost" style={{ fontSize: 12 }} disabled={busy === r.id} onClick={() => respondToRequest(r.id, 'REJECTED')}>Decline</button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {connections.length > 0 && (
                <div style={{ marginBottom: 48 }}>
                  <p className="label" style={{ marginBottom: 20 }}>Connected</p>
                  <div className="row-list">
                    {connections.map(r => {
                      const other = r.fromUserId === user.id ? r.toName : r.fromName
                      return (
                        <div key={r.id} className="row-item">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
                            <div>
                              <div style={{ fontSize: 15, fontWeight: 600 }}>{other}</div>
                              <div style={{ fontSize: 13, color: 'var(--text-3)', marginTop: 3 }}>
                                {INTENT_LABELS[r.intent] ?? r.intent} · {r.fromUserId === user.id ? 'you reached out' : 'they reached out'}
                              </div>
                            </div>
                            <div style={{ fontSize: 14, textAlign: 'right' }}>
                              <a href={`mailto:${r.contactEmail}`} style={{ color: 'var(--text)', fontWeight: 600 }}>{r.contactEmail}</a>
                              {r.contactLinkedin && (
                                <div style={{ marginTop: 4 }}>
                                  <a href={r.contactLinkedin} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text)' }}>LinkedIn</a>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {sentRequests.length > 0 && (
                <div>
                  <p className="label" style={{ marginBottom: 20 }}>Sent, awaiting a reply</p>
                  <div className="row-list">
                    {sentRequests.map(r => (
                      <div key={r.id} className="row-item">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <div style={{ fontSize: 14 }}>To {r.toName}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 3 }}>{INTENT_LABELS[r.intent] ?? r.intent}</div>
                          </div>
                          <StatusPill status={r.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {incomingRequests.length + sentRequests.length + connections.length === 0 && (
                <div style={{ padding: '40px 0', borderTop: '1px solid var(--rule)' }}>
                  <p style={{ fontSize: 14, color: 'var(--text-2)' }}>No collaboration requests yet.</p>
                </div>
              )}
            </div>
          )}

          {/* ── PEOPLE ── */}
          {tab === 'people' && (
            <div className="fade-up">
              <h2 style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em', marginBottom: 8 }}>
                {network.count === 0 ? 'Your network is empty' : `${network.count} ${network.count === 1 ? 'connection' : 'connections'}`}
              </h2>
              <p style={{ fontSize: 15, color: 'var(--text-2)', marginBottom: 28, maxWidth: '60ch' }}>
                {network.count === 0
                  ? 'When someone accepts your request, application or interest, or you accept theirs, they join your network with their contact details.'
                  : 'People you’ve connected with. Their contact details are on your network page.'}
              </p>
              {network.recent.length > 0 && (
                <div className="row-list" style={{ marginBottom: 28 }}>
                  {network.recent.map(c => (
                    <div key={c.userId} className="row-item" style={{ padding: '16px 0' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                        <span className="avatar" aria-hidden="true">{c.name[0]?.toUpperCase()}</span>
                        <div>
                          <div style={{ fontSize: 15, fontWeight: 600 }}>{c.name}</div>
                          <div style={{ fontSize: 13, color: 'var(--text-3)' }}>
                            {[ROLE_LABELS[c.role] ?? c.role, c.organisation].filter(Boolean).join(' · ')} · since {formatDate(c.since)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {network.count > 0 && <Link href="/network" className="btn btn-primary">Open my network</Link>}
                <Link href="/people" className="btn btn-ghost">Find people</Link>
              </div>
            </div>
          )}

        </main>
      </div>

      <Footer />
    </div>
  )
}

function OppRow({ opp, showViewBtn }: { opp: DashboardProps['opportunities'][0]; showViewBtn?: boolean }) {
  return (
    <div className="row-item hover-row">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span className="tag">{OPPORTUNITY_TYPE_LABELS[opp.type] ?? opp.type}</span>
            {opp.organisation && <span style={{ fontSize: 11, color: 'var(--text-3)' }}>{opp.organisation}</span>}
          </div>
          <Link href={`/opportunities/${opp.id}`} style={{ fontSize: 14, fontWeight: 500, color: 'var(--text)', textDecoration: 'none' }}>
            {opp.title}
          </Link>
          <p style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 4, lineHeight: 1.5 }}>
            {opp.description.slice(0, 110)}{opp.description.length > 110 ? '…' : ''}
          </p>
          <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 6 }}>
            {opp.applicationCount} applied{opp.deadline ? ` · Due ${formatDate(opp.deadline)}` : ''}
          </div>
        </div>
        {showViewBtn && (
          <Link href={`/opportunities/${opp.id}`} className="btn btn-ghost" style={{ fontSize: 11, flexShrink: 0 }}>
            View
          </Link>
        )}
      </div>
    </div>
  )
}

function StatusPill({ status }: { status: string }) {
  const color = STATUS_COLOR[status] ?? 'var(--text-3)'
  return (
    <span style={{ fontSize: 12, fontWeight: 600, color, border: `1px solid ${color}`, padding: '3px 10px', borderRadius: 2, whiteSpace: 'nowrap' }}>
      {STATUS_LABELS[status] ?? status}
    </span>
  )
}
