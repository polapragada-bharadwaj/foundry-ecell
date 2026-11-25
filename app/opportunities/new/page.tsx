'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Navbar from '@/components/common/Navbar'
import Footer from '@/components/common/Footer'
import PageHeader from '@/components/common/PageHeader'
import { OPPORTUNITY_TYPE_LABELS, ROLE_LABELS, POSTER_ROLES, ALLOWED_TYPES_BY_ROLE, investmentCounterpart } from '@/lib/utils'

const TARGET_ROLES_BY_POSTER: Record<string, string[]> = {
  INVESTOR: ['FOUNDER', 'STUDENT', 'ALUMNI'],
  FOUNDER:  ['STUDENT', 'FACULTY', 'ALUMNI'],
  PARTNER:  ['STUDENT', 'FACULTY', 'ALUMNI'],
  FACULTY:  ['STUDENT', 'ALUMNI'],
  ALUMNI:   ['STUDENT'],
  ADMIN:    ['INVESTOR', 'FOUNDER', 'STUDENT', 'FACULTY', 'ALUMNI', 'PARTNER'],
}

const TYPE_HINTS: Partial<Record<string, string>> = {
  INTERNSHIP:    'Visible to Students — paid or unpaid placement.',
  PROJECT:       'Visible to Students and Faculty — a live project needing outside talent.',
  MENTORSHIP:    'An offer to guide, or an open call for guidance.',
  COLLABORATION: 'Open collaboration across roles.',
  CHALLENGE:     'A business problem for teams to solve.',
  TALK:          'An offer or invitation to speak.',
  JOB:           'A full-time or part-time role.',
}

export default function NewOpportunityPage() {
  const [myRole, setMyRole] = useState<string | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [fetchingRole, setFetchingRole] = useState(true)
  const [canPost, setCanPost] = useState(false)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [type, setType] = useState('')
  const [targetRoles, setTargetRoles] = useState<string[]>([])
  const [organisation, setOrganisation] = useState('')
  const [location, setLocation] = useState('')
  const [compensation, setCompensation] = useState('')
  const [deadline, setDeadline] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const router = useRouter()

  useEffect(() => {
    fetch('/api/auth/me').then(r => r.json()).then(d => {
      if (!d.user) { router.push('/login'); return }
      setMyRole(d.user.primaryRole)
      setIsAdmin(d.user.isAdmin)
      setCanPost(d.user.isAdmin || POSTER_ROLES.has(d.user.primaryRole))
    }).finally(() => setFetchingRole(false))
  }, [router])

  const allowedTypes: string[] = isAdmin ? Object.keys(OPPORTUNITY_TYPE_LABELS) : ALLOWED_TYPES_BY_ROLE[myRole ?? ''] ?? []
  // An Investment listing always faces the other side of the deal (the server
  // enforces this too), so its audience is shown, not chosen.
  const counterpart = !isAdmin && type === 'INVESTMENT' ? investmentCounterpart(myRole) : null
  const allowedTargetRoles: string[] = counterpart ? [] : isAdmin ? ['INVESTOR','FOUNDER','STUDENT','FACULTY','ALUMNI','PARTNER'] : TARGET_ROLES_BY_POSTER[myRole ?? ''] ?? []
  const isInvestorCall = myRole === 'INVESTOR' && type === 'INVESTMENT'
  const typeHint =
    type === 'INVESTMENT'
      ? counterpart === 'FOUNDER'
        ? 'Shown to Founders. Announce what you invest in; founders can express interest and you choose who to meet.'
        : counterpart === 'INVESTOR'
          ? 'Shown to Investors. Describe your raise; investors can express interest and you choose who to meet.'
          : 'A funding ask or funding call.'
      : TYPE_HINTS[type]

  function toggleRole(r: string) {
    setTargetRoles(prev => prev.includes(r) ? prev.filter(x => x !== r) : [...prev, r])
  }

  function handleTypeChange(t: string) {
    setType(t)
    const other = t === 'INVESTMENT' && !isAdmin ? investmentCounterpart(myRole) : null
    if (other) setTargetRoles([other])
    else if (myRole === 'FOUNDER' && (t === 'INTERNSHIP' || t === 'PROJECT')) setTargetRoles(['STUDENT'])
    else setTargetRoles([])
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!type) { setError('Select an opportunity type.'); return }
    setLoading(true)
    try {
      const res = await fetch('/api/opportunities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, type, targetRoles, organisation, location, compensation, deadline: deadline || undefined }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || 'Failed to post.'); return }
      router.push('/dashboard')
    } catch { setError('Something went wrong.') }
    finally { setLoading(false) }
  }

  if (fetchingRole) return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />
      <div style={{ paddingTop: 120, textAlign: 'center', color: 'var(--text-3)' }}>Loading…</div>
    </div>
  )

  if (!canPost) return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />
      <div className="container" style={{ paddingTop: 100, paddingBottom: 80, maxWidth: 560 }}>
        <div style={{ borderTop: '1px solid var(--rule)', paddingTop: 40 }}>
          <p className="label" style={{ marginBottom: 16 }}>Access restricted</p>
          <h1 style={{ fontSize: 28, fontWeight: 700, letterSpacing: '-0.02em', marginBottom: 16 }}>
            {ROLE_LABELS[myRole ?? ''] ?? 'Your role'} accounts cannot post opportunities
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text-2)', lineHeight: 1.7, marginBottom: 32 }}>
            {myRole === 'STUDENT' && 'As a Student, browse and apply to open listings.'}
            {myRole !== 'STUDENT' && 'Opportunities can be posted by Investors, Founders, Industry Partners, Faculty and Alumni.'}
          </p>
          <div style={{ display: 'flex', gap: 12 }}>
            <Link href="/opportunities" className="btn btn-primary">Browse opportunities</Link>
            <Link href="/dashboard" className="btn btn-ghost">Dashboard</Link>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />

      <div>
        <PageHeader
          back={{ href: '/opportunities', label: 'Opportunities' }}
          title="Post an opportunity"
          intro={<>Posting as {ROLE_LABELS[myRole ?? ''] ?? myRole}. {isAdmin ? 'Admin listings go live immediately.' : 'The E-Cell team reviews every listing before it goes live.'}</>}
        />

        <div className="container page-body">
          <div className="split-aside">

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 36 }}>

              {/* Type */}
              <div>
                <p className="label" style={{ marginBottom: 14 }}>Opportunity type *</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {allowedTypes.map(t => (
                    <button key={t} type="button" onClick={() => handleTypeChange(t)} style={{
                      fontSize: 12.5, padding: '8px 16px', borderRadius: 2, cursor: 'pointer',
                      border: `1px solid ${type === t ? 'var(--gold)' : 'var(--rule-light)'}`,
                      background: type === t ? 'var(--gold-dim)' : 'transparent',
                      color: type === t ? 'var(--gold)' : 'var(--text-2)',
                      fontFamily: 'inherit',
                    }}>
                      {OPPORTUNITY_TYPE_LABELS[t]}
                    </button>
                  ))}
                </div>
                {type && typeHint && (
                  <p style={{ fontSize: 14, color: 'var(--text-2)', marginTop: 12 }}>{typeHint}</p>
                )}
              </div>

              {/* Title */}
              <div>
                <label style={{ display: 'block', fontSize: 11, color: 'var(--text-3)', letterSpacing: '0.08em', marginBottom: 10 }}>TITLE *</label>
                <input className="input" type="text" value={title} onChange={e => setTitle(e.target.value)} required
                  placeholder={
                    isInvestorCall ? 'e.g. Backing pre-seed climate and SaaS founders' :
                    type === 'INVESTMENT' ? 'e.g. Seed funding — GreenRoute, climate-tech startup' :
                    type === 'INTERNSHIP' ? 'e.g. Product Marketing Intern — Summer 2025' :
                    type === 'PROJECT' ? 'e.g. Market research for EdTech expansion' :
                    'Title of the opportunity'
                  }
                />
              </div>

              {/* Description */}
              <div>
                <label style={{ display: 'block', fontSize: 11, color: 'var(--text-3)', letterSpacing: '0.08em', marginBottom: 10 }}>DESCRIPTION *</label>
                <textarea className="input" value={description} onChange={e => setDescription(e.target.value)} required rows={6}
                  placeholder={
                    isInvestorCall ? 'What you invest in (stage, sectors, cheque size) and what you want to see from founders…' :
                    type === 'INVESTMENT' ? 'Describe your startup, the problem you solve, your traction and what you need from an investor…' :
                    type === 'INTERNSHIP' ? 'Describe the role, responsibilities and what the intern will gain…' :
                    'Describe the opportunity, what participants will do, any requirements…'
                  }
                />
              </div>

              {/* Target roles */}
              {allowedTargetRoles.length > 0 && (
                <div>
                  <p className="label" style={{ marginBottom: 6 }}>Who is this for?</p>
                  <p style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 14 }}>Leave blank to show to all eligible roles.</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {allowedTargetRoles.map(r => (
                      <button key={r} type="button" onClick={() => toggleRole(r)} style={{
                        fontSize: 12.5, padding: '8px 16px', borderRadius: 2, cursor: 'pointer',
                        border: `1px solid ${targetRoles.includes(r) ? 'var(--gold)' : 'var(--rule-light)'}`,
                        background: targetRoles.includes(r) ? 'var(--gold-dim)' : 'transparent',
                        color: targetRoles.includes(r) ? 'var(--gold)' : 'var(--text-2)',
                        fontFamily: 'inherit',
                      }}>
                        {ROLE_LABELS[r]}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Details row */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11, color: 'var(--text-3)', letterSpacing: '0.08em', marginBottom: 10 }}>ORGANISATION</label>
                  <input className="input" type="text" value={organisation} onChange={e => setOrganisation(e.target.value)} placeholder="Company or institute" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 11, color: 'var(--text-3)', letterSpacing: '0.08em', marginBottom: 10 }}>LOCATION</label>
                  <input className="input" type="text" value={location} onChange={e => setLocation(e.target.value)} placeholder="Remote / Chennai / etc." />
                </div>
                {['INTERNSHIP','PROJECT','JOB','INVESTMENT'].includes(type) && (
                  <div>
                    <label style={{ display: 'block', fontSize: 11, color: 'var(--text-3)', letterSpacing: '0.08em', marginBottom: 10 }}>
                      {isInvestorCall ? 'CHEQUE SIZE' : type === 'INVESTMENT' ? 'AMOUNT / ASK' : 'COMPENSATION'}
                    </label>
                    <input className="input" type="text" value={compensation} onChange={e => setCompensation(e.target.value)}
                      placeholder={isInvestorCall ? 'e.g. ₹50L–₹2Cr' : type === 'INVESTMENT' ? 'e.g. Raising ₹1Cr seed' : '₹20,000/month or Unpaid'}
                    />
                  </div>
                )}
                <div>
                  <label style={{ display: 'block', fontSize: 11, color: 'var(--text-3)', letterSpacing: '0.08em', marginBottom: 10 }}>
                    {type === 'INVESTMENT' ? 'CLOSING DATE' : 'DEADLINE'}
                  </label>
                  <input className="input" type="date" value={deadline} onChange={e => setDeadline(e.target.value)} />
                </div>
              </div>

              {error && <p style={{ fontSize: 13, color: '#b2453f' }}>{error}</p>}

              <div>
                <button type="submit" className="btn btn-primary" disabled={loading} style={{ fontSize: 13 }}>
                  {loading ? 'Submitting…' : isAdmin ? 'Post opportunity' : 'Submit for review'}
                </button>
              </div>
            </form>

            {/* Sidebar hint */}
            <div style={{ position: 'sticky', top: 80, fontSize: 13 }}>
              <p className="label" style={{ marginBottom: 16 }}>How it works</p>
              {[
                { n: '01', t: 'Submit your listing', d: 'Fill in the form and submit. Non-admin accounts go to a review queue.' },
                { n: '02', t: 'Admin approves', d: 'The E-Cell team reviews and publishes your listing within 24 hours.' },
                { n: '03', t: 'Receive applications', d: 'Eligible users apply and you get notified. Manage responses from your dashboard.' },
              ].map(s => (
                <div key={s.n} style={{ display: 'grid', gridTemplateColumns: '32px 1fr', gap: 10, marginBottom: 20 }}>
                  <span style={{ fontSize: 11, color: 'var(--text-3)', paddingTop: 2 }}>{s.n}</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 4 }}>{s.t}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-2)', lineHeight: 1.5 }}>{s.d}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  )
}
