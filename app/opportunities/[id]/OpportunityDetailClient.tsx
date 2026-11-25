'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Navbar from '@/components/common/Navbar'
import Footer from '@/components/common/Footer'
import PageHeader from '@/components/common/PageHeader'
import Description from '@/components/common/Description'
import { OPPORTUNITY_TYPE_LABELS, ROLE_LABELS, STATUS_LABELS, formatDate } from '@/lib/utils'

interface Props {
  opportunity: {
    id: string
    title: string
    description: string
    type: string
    targetRoles: string[]
    status: string
    organisation: string
    location: string
    compensation: string
    deadline: string | null
    createdBy: string
    createdById: string
    applicationCount: number
    createdAt: string
  }
  isLoggedIn: boolean
  currentUserId: string | null
  viewerRole: string | null
  canApply: boolean
  canInterest: boolean
  viewerIsAdmin: boolean
  isOpen: boolean
  isExpired: boolean
  myResponseStatus: string | null
  hasApplied: boolean
}

const COMPENSATION_LABEL: Record<string, string> = {
  INVESTMENT: 'Amount / ask',
  INTERNSHIP: 'Stipend',
  PROJECT: 'Compensation',
  JOB: 'Salary',
}

export default function OpportunityDetailClient({
  opportunity, isLoggedIn, currentUserId, viewerRole, canApply, canInterest, viewerIsAdmin, isOpen: open, isExpired: expired,
  myResponseStatus, hasApplied: initHasApplied,
}: Props) {
  const [coverNote, setCoverNote] = useState('')
  const [applying, setApplying] = useState(false)
  const [hasApplied, setHasApplied] = useState(initHasApplied)
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  const isOwner = currentUserId === opportunity.createdById
  const typeLabel = OPPORTUNITY_TYPE_LABELS[opportunity.type] ?? opportunity.type
  const isActive = opportunity.status === 'ACTIVE'
  const [closing, setClosing] = useState(false)
  const [closed, setClosed] = useState(false)

  async function closeListing() {
    if (!window.confirm('Close this listing? It will stop accepting responses and leave the public list.')) return
    setClosing(true)
    setError('')
    try {
      const res = await fetch(`/api/opportunities/${opportunity.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'CLOSED' }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error || 'The listing could not be closed. Try again.')
        return
      }
      setClosed(true)
      router.refresh()
    } catch {
      setError('You appear to be offline. Try again when you are connected.')
    } finally {
      setClosing(false)
    }
  }

  async function handleApply(e: React.FormEvent) {
    e.preventDefault()
    setApplying(true)
    setError('')
    try {
      const res = await fetch(`/api/opportunities/${opportunity.id}/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ coverNote }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || 'That could not be sent. Your note is still here; try again.')
        return
      }
      setHasApplied(true)
      setShowForm(false)
      router.refresh()
    } catch {
      setError('You appear to be offline. Your note is still here; try again when you are connected.')
    } finally {
      setApplying(false)
    }
  }

  // Called as a plain function (not <ApplyPanel />): a component defined inside
  // render is a new type every render, which remounted the form and dropped
  // focus from the cover-note textarea on each keystroke.
  function renderApplyPanel() {
    // A closed or expired listing says so to everyone except its owner
    // (who still gets their management view below).
    if (viewerIsAdmin && !isOwner && opportunity.status === 'PENDING') return (
      <>
        <p className="aside-text">This is a preview. The listing is waiting for review and isn’t public yet.</p>
        <Link href="/admin" className="btn btn-primary">Review in admin panel</Link>
      </>
    )

    if (!open && !isOwner && !hasApplied) return (
      <p className="aside-text">
        {expired ? 'This listing passed its deadline and no longer accepts responses.' : 'This listing is closed.'}
      </p>
    )

    if (!isLoggedIn) return (
      <>
        <p className="aside-text">Sign in to apply. Applications go straight to the poster.</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link href="/login" className="btn btn-primary">Sign in</Link>
          <Link href="/register" className="btn btn-ghost">Create an account</Link>
        </div>
      </>
    )

    if (isOwner) return (
      <>
        <p className="aside-text">
          {closed || opportunity.status === 'CLOSED'
            ? 'This listing is closed and no longer accepts responses.'
            : expired
              ? 'This listing passed its deadline and closed automatically.'
              : opportunity.status === 'PENDING'
                ? 'Waiting for the E-Cell team to approve it. You’ll be notified when it goes live.'
                : 'This is your listing. Review responses from your dashboard.'}
        </p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <Link href="/dashboard" className="btn btn-ghost">My listings</Link>
          {isActive && !expired && !closed && (
            <button type="button" className="btn btn-ghost" style={{ color: 'var(--red)' }} disabled={closing} onClick={closeListing}>
              {closing ? 'Closing…' : 'Close listing'}
            </button>
          )}
        </div>
        {error && <p role="alert" style={{ fontSize: 14, color: 'var(--red)' }}>{error}</p>}
      </>
    )

    if (hasApplied) {
      const st = myResponseStatus
      const what = st === 'INTEREST' || canInterest ? 'interest' : 'application'
      return (
        <p className="aside-text" style={{ color: st === 'REJECTED' || st === 'WITHDRAWN' ? 'var(--text-2)' : 'var(--green)', fontWeight: 600 }}>
          {st === 'ACCEPTED' ? `${opportunity.createdBy} accepted your ${what}. Their contact details are in your dashboard.` :
           st === 'REJECTED' ? `${opportunity.createdBy} declined your ${what}.` :
           st === 'WITHDRAWN' ? `You withdrew your ${what}.` :
           what === 'interest' ? 'Interest sent. You’ll be notified when they respond.' :
           'Application sent. You’ll be notified when the poster responds.'}
        </p>
      )
    }

    if (!open) return (
      <p className="aside-text">
        {expired ? 'This listing passed its deadline and no longer accepts responses.' : 'This listing is closed.'}
      </p>
    )

    if (!canApply && !canInterest) {
      const reason =
        viewerRole === 'INVESTOR' || viewerRole === 'FOUNDER' || viewerRole === 'PARTNER'
          ? `This listing isn’t open to ${ROLE_LABELS[viewerRole] ?? 'your role'}. To reach the poster, send a collaboration request.` :
        opportunity.targetRoles.length > 0 && !opportunity.targetRoles.includes(viewerRole ?? '') ?
          `This listing is open to ${opportunity.targetRoles.map(r => ROLE_LABELS[r] ?? r).join(', ')}.` :
          'Your role isn’t eligible to apply to this listing.'
      return (
        <>
          <p className="aside-text">{reason}</p>
          <Link href="/people" className="btn btn-ghost">Find people to contact</Link>
        </>
      )
    }

    if (!showForm) return (
      <>
        <p className="aside-text">
          {canInterest
            ? `Let ${opportunity.createdBy} know you’re interested. If they accept, you’ll both get each other’s contact details.`
            : `Applications go straight to ${opportunity.createdBy}.`}
        </p>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>
          {canInterest ? 'Express interest' : 'Apply now'}
        </button>
      </>
    )

    return (
      <form onSubmit={handleApply} style={{ display: 'grid', gap: 12 }}>
        <label htmlFor="cover-note" className="label">{canInterest ? 'Note (optional)' : 'Cover note (optional)'}</label>
        <textarea
          id="cover-note"
          className="input"
          value={coverNote}
          onChange={e => setCoverNote(e.target.value)}
          placeholder={canInterest
            ? opportunity.type === 'INVESTMENT' ? 'A line about your fund, thesis or venture' : 'A line about you and why you’re interested'
            : "Why you're interested and what you bring"}
          rows={5}
        />
        {error && <p role="alert" style={{ fontSize: 14, color: 'var(--red)' }}>{error}</p>}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="submit" className="btn btn-primary" disabled={applying}>
            {applying ? 'Sending…' : canInterest ? 'Send interest' : 'Send application'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
        </div>
      </form>
    )
  }

  const facts = [
    { l: 'Type', v: typeLabel },
    opportunity.organisation && { l: 'Organisation', v: opportunity.organisation },
    opportunity.location && { l: 'Location', v: opportunity.location },
    opportunity.compensation && { l: COMPENSATION_LABEL[opportunity.type] ?? 'Compensation', v: opportunity.compensation },
    { l: 'Deadline', v: opportunity.deadline ? formatDate(opportunity.deadline) : 'Rolling' },
    { l: 'Responses', v: String(opportunity.applicationCount) },
    { l: 'Posted', v: `${formatDate(opportunity.createdAt)} by ${opportunity.createdBy}` },
  ].filter((x): x is { l: string; v: string } => Boolean(x))

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />

      <PageHeader
        back={{ href: '/opportunities', label: 'All opportunities' }}
        title={opportunity.title}
        intro={
          <span style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 12px' }}>
            <span className="tag tag-gold">{typeLabel}</span>
            {(!isActive || expired) && <span className="tag">{STATUS_LABELS[expired ? 'EXPIRED' : opportunity.status] ?? opportunity.status}</span>}
            <span>{[opportunity.organisation || opportunity.createdBy, opportunity.location].filter(Boolean).join(' · ')}</span>
          </span>
        }
      />

      <div className="container page-body">
        <div className="split-aside">
          <div>
            <Description text={opportunity.description} />

            {opportunity.targetRoles.length > 0 && (
              <div style={{ marginTop: 40, paddingTop: 28, borderTop: '1px solid var(--rule)' }}>
                <h2 className="label" style={{ marginBottom: 12 }}>Open to</h2>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {opportunity.targetRoles.map(r => (
                    <span key={r} className="tag">{ROLE_LABELS[r] ?? r}</span>
                  ))}
                </div>
              </div>
            )}
          </div>

          <aside>
            <section className="aside-panel" aria-labelledby="apply-heading">
              <h2 id="apply-heading" className="aside-heading">
                {isOwner ? 'Your listing' : viewerIsAdmin && opportunity.status === 'PENDING' ? 'Pending review' : hasApplied ? (canInterest || myResponseStatus === 'INTEREST' ? 'Interest sent' : 'Applied') : !open ? 'Closed' : canInterest ? 'Interested?' : canApply || !isLoggedIn ? 'Apply' : 'Who can respond'}
              </h2>
              {renderApplyPanel()}
            </section>

            <dl className="facts">
              {facts.map(f => (
                <div key={f.l}>
                  <dt>{f.l}</dt>
                  <dd>{f.v}</dd>
                </div>
              ))}
            </dl>
          </aside>
        </div>
      </div>

      <Footer />
    </div>
  )
}
