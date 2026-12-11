'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Navbar from '@/components/common/Navbar'
import Footer from '@/components/common/Footer'
import Description from '@/components/common/Description'
import { ROLE_LABELS, OPPORTUNITY_TYPE_LABELS, STATUS_LABELS, formatDate, safeHref } from '@/lib/utils'

interface AdminProps {
  currentUserId: string
  users: Array<{
    id: string; email: string; displayName: string; isActive: boolean; isApproved: boolean; isAdmin: boolean
    roles: string[]; createdAt: string; lastLoginAt: string | null
    /** e.g. ["Google · iimtrichy.ac.in", "LinkedIn"] */
    signInWith: string[]
  }>
  opportunities: Array<{
    id: string; title: string; type: string; status: string; createdBy: string; applicationCount: number; createdAt: string
    description: string; targetRoles: string[]; organisation: string; location: string; compensation: string; deadline: string | null
    poster: { name: string; email: string; role: string; title: string; organisation: string; linkedinUrl: string; isActive: boolean; joined: string }
  }>
  pendingCount: number
  actions: Array<{ id: string; adminName: string; entityType: string; entityId: string; action: string; reason: string; createdAt: string }>
}

type Tab = 'overview' | 'users' | 'opportunities' | 'log'

const STATUS_COLOR: Record<string, string> = {
  PENDING: 'var(--gold-text)',
  ACTIVE: '#1f7a4d',
  CLOSED: 'var(--text-3)',
  DRAFT: 'var(--text-3)',
  EXPIRED: 'var(--text-3)',
}

const ASSIGNABLE_ROLES = ['STUDENT', 'FACULTY', 'ALUMNI', 'INVESTOR', 'FOUNDER', 'PARTNER', 'ADMIN']

export default function AdminClient({ currentUserId, users, opportunities, pendingCount, actions }: AdminProps) {
  const [tab, setTab] = useState<Tab>('overview')
  const [loading, setLoading] = useState<string | null>(null)
  const router = useRouter()

  const [userError, setUserError] = useState<{ id: string; msg: string } | null>(null)
  const pendingUsers = users.filter(u => u.isActive && !u.isApproved && !u.isAdmin)
  // Waiting-for-approval accounts first, so they are not missed.
  const sortedUsers = [...users].sort((a, b) => Number(pendingUsers.includes(b)) - Number(pendingUsers.includes(a)))

  async function userAction(userId: string, payload: Record<string, unknown>, confirmText?: string) {
    if (confirmText && !window.confirm(confirmText)) return
    setLoading(userId)
    setUserError(null)
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, ...payload }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setUserError({ id: userId, msg: data.error || 'That didn’t save. Try again.' })
        return
      }
      router.refresh()
    } catch {
      setUserError({ id: userId, msg: 'You appear to be offline. Try again when connected.' })
    } finally {
      setLoading(null)
    }
  }

  // Pending listings start expanded so the full submission is in front of the
  // admin before they can approve it.
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(opportunities.filter(o => o.status === 'PENDING').map(o => o.id)))
  const [declining, setDeclining] = useState<string | null>(null)
  const [reason, setReason] = useState('')
  const [oppError, setOppError] = useState<{ id: string; msg: string } | null>(null)

  function toggle(id: string) {
    setExpanded(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  async function updateOpp(opportunityId: string, status: string, why?: string) {
    setLoading(opportunityId)
    setOppError(null)
    try {
      const res = await fetch('/api/admin/opportunities', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ opportunityId, status, reason: why || undefined }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setOppError({ id: opportunityId, msg: data.error || 'That didn’t save. Try again.' })
        return
      }
      setDeclining(null)
      setReason('')
      router.refresh()
    } catch {
      setOppError({ id: opportunityId, msg: 'You appear to be offline. Try again when connected.' })
    } finally {
      setLoading(null)
    }
  }

  const tabs: Array<{ key: Tab; label: string }> = [
    { key: 'overview', label: 'Overview' },
    { key: 'users', label: `Users (${users.length})` },
    { key: 'opportunities', label: `Opportunities (${opportunities.length})` },
    { key: 'log', label: 'Action log' },
  ]

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />

      <div className="app-shell" style={{ paddingTop: 60, display: 'flex', minHeight: 'calc(100vh - 60px)' }}>

        {/* Sidebar */}
        <aside style={{ width: 220, flexShrink: 0, borderRight: '1px solid var(--rule)', position: 'sticky', top: 60, height: 'calc(100vh - 60px)', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '32px 20px 20px', borderBottom: '1px solid var(--rule)' }}>
            <p className="label" style={{ marginBottom: 4, color: 'var(--gold-text)' }}>Admin Panel</p>
            <p style={{ fontSize: 12, color: 'var(--text-3)' }}>Foundry management</p>
          </div>
          <nav style={{ padding: '16px 0' }}>
            {tabs.map(t => (
              <button key={t.key} onClick={() => setTab(t.key)} className={`sidenav-item${tab === t.key ? ' active' : ''}`}>
                {t.label}
              </button>
            ))}
          </nav>
          <div style={{ borderTop: '1px solid var(--rule)', padding: '12px 0', marginTop: 'auto' }}>
            <Link href="/dashboard" className="sidenav-item">Back to dashboard</Link>
          </div>
        </aside>

        {/* Main */}
        <main style={{ flex: 1, padding: '48px 56px' }}>

          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="fade-up">
              <h2 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.025em', marginBottom: 48 }}>
                Platform health
              </h2>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 1, border: '1px solid var(--rule)', marginBottom: 56 }}>
                {[
                  { n: users.length, l: 'Total users' },
                  { n: users.filter(u => u.isActive).length, l: 'Active users' },
                  { n: opportunities.length, l: 'Total listings' },
                  { n: pendingCount, l: 'Pending review', highlight: pendingCount > 0 },
                ].map((s, i) => (
                  <div key={s.l} style={{ padding: '28px 24px', borderRight: i < 3 ? '1px solid var(--rule)' : 'none' }}>
                    <div className="stat-num" style={{ color: 'highlight' in s && s.highlight ? 'var(--gold-text)' : undefined }}>{s.n}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 6 }}>{s.l}</div>
                  </div>
                ))}
              </div>

              {pendingUsers.length > 0 && (
                <div style={{ padding: '20px 24px', border: '1px solid var(--gold)', background: 'var(--gold-dim)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <span style={{ fontSize: 14, color: 'var(--gold-text)' }}>
                    {pendingUsers.length} account{pendingUsers.length > 1 ? 's' : ''} waiting for approval
                  </span>
                  <button className="btn btn-primary" style={{ fontSize: 12 }} onClick={() => setTab('users')}>
                    Review accounts
                  </button>
                </div>
              )}

              {pendingCount > 0 && (
                <div style={{ padding: '20px 24px', border: '1px solid var(--gold)', background: 'var(--gold-dim)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 14, color: 'var(--gold-text)' }}>
                    {pendingCount} opportunit{pendingCount > 1 ? 'ies' : 'y'} waiting for review
                  </span>
                  <button className="btn btn-primary" style={{ fontSize: 12 }} onClick={() => setTab('opportunities')}>
                    Review now
                  </button>
                </div>
              )}
            </div>
          )}

          {/* USERS */}
          {tab === 'users' && (
            <div className="fade-up">
              <h2 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.025em', marginBottom: 40 }}>
                {users.length} registered accounts
              </h2>

              {/* Header */}
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 170px 110px 230px', gap: 24, padding: '0 0 12px', borderBottom: '1px solid var(--rule)' }}>
                <span className="label">User</span>
                <span className="label">Role</span>
                <span className="label">Joined</span>
                <span className="label">Access</span>
              </div>

              {sortedUsers.map(user => {
                const isSelf = user.id === currentUserId
                const pending = pendingUsers.includes(user)
                const busy = loading === user.id
                return (
                <div key={user.id} className="hover-row" style={{ padding: '20px 0', borderBottom: '1px solid var(--rule)', opacity: user.isActive ? 1 : 0.5 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 170px 110px 230px', gap: 24, alignItems: 'center' }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 500 }}>
                        {user.displayName || user.email}
                        {user.isAdmin && <span style={{ fontSize: 12, color: 'var(--gold-text)', marginLeft: 8, border: '1px solid var(--gold)40', padding: '1px 6px', borderRadius: 2 }}>ADMIN</span>}
                        {pending && <span style={{ fontSize: 12, color: 'var(--gold-text)', marginLeft: 8 }}>· Awaiting approval</span>}
                        {!user.isActive && <span style={{ fontSize: 12, color: '#b2453f', marginLeft: 8 }}>· Deactivated</span>}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2, overflowWrap: 'anywhere' }}>{user.email}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2 }}>
                        {user.signInWith.length ? `Signs in with ${user.signInWith.join(', ')}` : 'Has not signed in since passwords were removed'}
                      </div>
                    </div>
                    <select
                      className="input"
                      aria-label={`Role for ${user.displayName || user.email}`}
                      style={{ fontSize: 12, padding: '6px 8px' }}
                      value={user.roles[0] ?? ''}
                      disabled={busy}
                      onChange={e => userAction(user.id, { action: 'setRole', role: e.target.value },
                        `Change ${user.displayName || user.email} to ${ROLE_LABELS[e.target.value] ?? e.target.value}? They will be signed out.`)}
                    >
                      {ASSIGNABLE_ROLES.map(r => <option key={r} value={r}>{ROLE_LABELS[r] ?? r}</option>)}
                    </select>
                    <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{formatDate(user.createdAt)}</div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {busy ? <span style={{ fontSize: 12, color: 'var(--text-3)' }}>Saving…</span> : pending ? (
                        <>
                          <button className="btn btn-primary" style={{ fontSize: 11 }} onClick={() => userAction(user.id, { action: 'approve' })}>Approve</button>
                          <button className="btn btn-ghost" style={{ fontSize: 11, color: '#b2453f', borderColor: 'rgba(178,69,63,0.3)' }}
                            onClick={() => userAction(user.id, { action: 'reject' }, `Reject ${user.email}? Their account will be deactivated.`)}>Reject</button>
                        </>
                      ) : isSelf ? (
                        <span style={{ fontSize: 12, color: 'var(--text-3)' }}>You</span>
                      ) : (
                        <>
                          <button
                            className="btn btn-ghost"
                            style={{ fontSize: 11, color: user.isActive ? '#b2453f' : '#1f7a4d', borderColor: user.isActive ? 'rgba(178,69,63,0.3)' : 'rgba(31,122,77,0.3)' }}
                            onClick={() => userAction(user.id, { action: 'setActive', isActive: !user.isActive },
                              user.isActive ? `Deactivate ${user.email}? They will be signed out everywhere.` : undefined)}
                          >
                            {user.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            className="btn btn-ghost"
                            style={{ fontSize: 11 }}
                            onClick={() => userAction(user.id, { action: 'setAdmin', isAdmin: !user.isAdmin },
                              user.isAdmin ? `Remove admin rights from ${user.email}?` : `Make ${user.email} an admin? Admins can approve users and change roles.`)}
                          >
                            {user.isAdmin ? 'Remove admin' : 'Make admin'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  {userError?.id === user.id && <p role="alert" style={{ fontSize: 12, color: '#b2453f', marginTop: 8 }}>{userError.msg}</p>}
                </div>
                )
              })}
            </div>
          )}

          {/* OPPORTUNITIES */}
          {tab === 'opportunities' && (
            <div className="fade-up">
              <h2 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.025em', marginBottom: 40 }}>
                {pendingCount > 0 ? `${pendingCount} pending review` : 'All listings'}
              </h2>

              <ul className="data-list" style={{ borderTop: '1px solid var(--rule)' }}>
                {opportunities.map(opp => {
                  const open = expanded.has(opp.id)
                  const busyHere = loading === opp.id
                  return (
                    <li key={opp.id} style={{ borderBottom: '1px solid var(--rule)', padding: '20px 0' }}>
                      {/* Summary row */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 6, flexWrap: 'wrap' }}>
                            <span className="tag">{OPPORTUNITY_TYPE_LABELS[opp.type] ?? opp.type}</span>
                            <span style={{ fontSize: 12, fontWeight: 600, color: STATUS_COLOR[opp.status], border: `1px solid ${STATUS_COLOR[opp.status]}`, padding: '3px 8px', borderRadius: 2 }}>
                              {STATUS_LABELS[opp.status] ?? opp.status}
                            </span>
                          </div>
                          <div style={{ fontSize: 16, fontWeight: 700 }}>{opp.title}</div>
                          <div style={{ fontSize: 13, color: 'var(--text-3)', marginTop: 4 }}>
                            by {opp.createdBy} · submitted {formatDate(opp.createdAt)} · {opp.applicationCount} {opp.applicationCount === 1 ? 'response' : 'responses'}
                          </div>
                        </div>
                        <button type="button" className="btn btn-ghost" style={{ fontSize: 13 }} aria-expanded={open} onClick={() => toggle(opp.id)}>
                          {open ? 'Hide details' : opp.status === 'PENDING' ? 'Review' : 'Details'}
                        </button>
                      </div>

                      {/* Full submission */}
                      {open && (
                        <div className="split-aside" style={{ marginTop: 24, gap: 40 }}>
                          <div>
                            <h3 className="label" style={{ marginBottom: 12 }}>Description</h3>
                            <Description text={opp.description} />
                          </div>
                          <aside style={{ position: 'static' }}>
                            <dl className="facts" style={{ marginTop: 0 }}>
                              {[
                                { l: 'Shown to', v: opp.targetRoles.length ? opp.targetRoles.map(r => ROLE_LABELS[r] ?? r).join(', ') : 'Everyone eligible' },
                                { l: 'Organisation', v: opp.organisation || '—' },
                                { l: 'Location', v: opp.location || '—' },
                                { l: 'Compensation / amount', v: opp.compensation || '—' },
                                { l: 'Deadline', v: opp.deadline ? formatDate(opp.deadline) : 'None (rolling)' },
                              ].map(f => (
                                <div key={f.l}><dt>{f.l}</dt><dd>{f.v}</dd></div>
                              ))}
                            </dl>

                            <h3 className="label" style={{ margin: '24px 0 10px' }}>Posted by</h3>
                            <div style={{ fontSize: 14, lineHeight: 1.6 }}>
                              <div style={{ fontWeight: 700 }}>{opp.poster.name}</div>
                              <div style={{ color: 'var(--text-2)' }}>
                                {[ROLE_LABELS[opp.poster.role] ?? opp.poster.role, opp.poster.title, opp.poster.organisation].filter(Boolean).join(' · ')}
                              </div>
                              <div>
                                <a href={`mailto:${opp.poster.email}`} style={{ color: 'var(--text)' }}>{opp.poster.email}</a>
                                {safeHref(opp.poster.linkedinUrl) && <> · <a href={safeHref(opp.poster.linkedinUrl)} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text)' }}>LinkedIn</a></>}
                              </div>
                              <div style={{ color: 'var(--text-3)' }}>
                                Member since {formatDate(opp.poster.joined)}{!opp.poster.isActive && ' · account deactivated'}
                              </div>
                            </div>

                            {/* Decision */}
                            <div style={{ marginTop: 24, display: 'grid', gap: 10 }}>
                              {declining === opp.id ? (
                                <>
                                  <label htmlFor={`reason-${opp.id}`} className="label">
                                    {opp.status === 'PENDING' ? 'Reason for declining (sent to the poster)' : 'Reason for closing (sent to the poster)'}
                                  </label>
                                  <textarea
                                    id={`reason-${opp.id}`}
                                    className="input"
                                    rows={3}
                                    value={reason}
                                    onChange={e => setReason(e.target.value)}
                                    placeholder="e.g. Please add the stipend and the time commitment, then resubmit."
                                  />
                                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                    <button className="btn btn-primary" style={{ fontSize: 13, background: 'var(--red)' }}
                                      disabled={busyHere || (opp.status === 'PENDING' && !reason.trim())}
                                      onClick={() => updateOpp(opp.id, 'CLOSED', reason.trim())}>
                                      {busyHere ? 'Saving…' : opp.status === 'PENDING' ? 'Decline listing' : 'Close listing'}
                                    </button>
                                    <button className="btn btn-ghost" style={{ fontSize: 13 }} onClick={() => { setDeclining(null); setReason('') }}>Cancel</button>
                                  </div>
                                </>
                              ) : (
                                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                  {opp.status === 'PENDING' && (
                                    <>
                                      <button className="btn btn-primary" style={{ fontSize: 13 }} disabled={busyHere} onClick={() => updateOpp(opp.id, 'ACTIVE')}>
                                        {busyHere ? 'Approving…' : 'Approve and publish'}
                                      </button>
                                      <button className="btn btn-ghost" style={{ fontSize: 13, color: 'var(--red)' }} onClick={() => { setDeclining(opp.id); setReason('') }}>
                                        Decline
                                      </button>
                                    </>
                                  )}
                                  {(opp.status === 'ACTIVE' || opp.status === 'EXPIRED') && (
                                    <button className="btn btn-ghost" style={{ fontSize: 13, color: 'var(--red)' }} onClick={() => { setDeclining(opp.id); setReason('') }}>
                                      Close listing
                                    </button>
                                  )}
                                  {(opp.status === 'CLOSED' || opp.status === 'DRAFT') && (
                                    <button className="btn btn-ghost" style={{ fontSize: 13 }} disabled={busyHere} onClick={() => updateOpp(opp.id, 'ACTIVE')}>
                                      {busyHere ? 'Saving…' : 'Reopen'}
                                    </button>
                                  )}
                                  <Link href={`/opportunities/${opp.id}`} className="btn btn-ghost" style={{ fontSize: 13 }}>
                                    Preview public page
                                  </Link>
                                </div>
                              )}
                              {oppError?.id === opp.id && <p role="alert" style={{ fontSize: 14, color: 'var(--red)' }}>{oppError.msg}</p>}
                            </div>
                          </aside>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          {/* LOG */}
          {tab === 'log' && (
            <div className="fade-up">
              <h2 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.025em', marginBottom: 40 }}>
                Recent admin actions
              </h2>
              {actions.length === 0 ? (
                <p style={{ fontSize: 14, color: 'var(--text-2)', padding: '32px 0', borderTop: '1px solid var(--rule)' }}>No admin actions yet.</p>
              ) : (
                <div className="row-list">
                  {actions.map(a => (
                    <div key={a.id} className="row-item">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <span style={{ fontSize: 14 }}>{a.adminName}</span>
                          <span style={{ fontSize: 14, color: 'var(--text-2)' }}> · </span>
                          <span style={{ fontSize: 14, color: 'var(--gold-text)' }}>{a.action}</span>
                          <span style={{ fontSize: 14, color: 'var(--text-2)' }}> on {a.entityType}</span>
                          {a.reason && <span style={{ fontSize: 13, color: 'var(--text-3)', fontStyle: 'italic' }}> · {a.reason}</span>}
                        </div>
                        <span style={{ fontSize: 11, color: 'var(--text-3)', flexShrink: 0, marginLeft: 16 }}>{formatDate(a.createdAt)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

        </main>
      </div>

      <Footer />
    </div>
  )
}
