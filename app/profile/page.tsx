'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Navbar from '@/components/common/Navbar'
import Footer from '@/components/common/Footer'
import PageHeader from '@/components/common/PageHeader'

export default function ProfilePage() {
  const [displayName, setDisplayName] = useState('')
  const [bio, setBio] = useState('')
  const [organisation, setOrganisation] = useState('')
  const [title, setTitle] = useState('')
  const [location, setLocation] = useState('')
  const [linkedinUrl, setLinkedinUrl] = useState('')
  const [websiteUrl, setWebsiteUrl] = useState('')
  const [isPublic, setIsPublic] = useState(true)
  const [loading, setLoading] = useState(false)
  const [fetching, setFetching] = useState(true)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()

  useEffect(() => {
    fetch('/api/auth/me').then(r => r.json()).then(d => {
      if (!d.user) { router.push('/login'); return }
      const p = d.user.profile
      if (p) {
        setDisplayName(p.displayName ?? '')
        setBio(p.bio ?? '')
        setOrganisation(p.organisation ?? '')
        setTitle(p.title ?? '')
        setLocation(p.location ?? '')
        setLinkedinUrl(p.linkedinUrl ?? '')
        setWebsiteUrl(p.websiteUrl ?? '')
        setIsPublic(p.isPublic ?? true)
      } else {
        setDisplayName(d.user.displayName ?? '')
      }
    }).finally(() => setFetching(false))
  }, [router])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSaved(false)
    setLoading(true)
    const res = await fetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName, bio, organisation, title, location, linkedinUrl, websiteUrl, isPublic }),
    })
    const data = await res.json()
    if (!res.ok) setError(data.error || 'Failed to save.')
    else setSaved(true)
    setLoading(false)
  }

  const fields = [
    { label: 'DISPLAY NAME', value: displayName, setter: setDisplayName, type: 'text', required: true, placeholder: 'Your name' },
    { label: 'TITLE / ROLE', value: title, setter: setTitle, type: 'text', placeholder: 'e.g. MBA Student, Founder at Acme' },
    { label: 'ORGANISATION', value: organisation, setter: setOrganisation, type: 'text', placeholder: 'IIM Tiruchirappalli' },
    { label: 'LOCATION', value: location, setter: setLocation, type: 'text', placeholder: 'Chennai, India' },
    { label: 'LINKEDIN URL', value: linkedinUrl, setter: setLinkedinUrl, type: 'url', placeholder: 'https://linkedin.com/in/…' },
    { label: 'WEBSITE', value: websiteUrl, setter: setWebsiteUrl, type: 'url', placeholder: 'https://yoursite.com' },
  ]

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />

      <div>
        <PageHeader
          back={{ href: '/dashboard', label: 'Dashboard' }}
          title="Edit profile"
          intro="Your profile is visible to other members of the network."
        />

        <div className="container page-body">
          {fetching ? (
            <p style={{ color: 'var(--text-3)', fontSize: 14 }}>Loading…</p>
          ) : (
            <div className="split-aside">

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>

                {fields.map(f => (
                  <div key={f.label}>
                    <label style={{ display: 'block', fontSize: 11, color: 'var(--text-3)', letterSpacing: '0.08em', marginBottom: 10 }}>
                      {f.label}{f.required && ' *'}
                    </label>
                    <input
                      className="input"
                      type={f.type}
                      value={f.value}
                      onChange={e => f.setter(e.target.value)}
                      required={f.required}
                      placeholder={f.placeholder}
                    />
                  </div>
                ))}

                <div>
                  <label style={{ display: 'block', fontSize: 11, color: 'var(--text-3)', letterSpacing: '0.08em', marginBottom: 10 }}>BIO</label>
                  <textarea
                    className="input"
                    value={bio}
                    onChange={e => setBio(e.target.value)}
                    rows={4}
                    placeholder="A short introduction about yourself…"
                  />
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: 13, color: 'var(--text-2)' }}>
                  <input
                    type="checkbox"
                    checked={isPublic}
                    onChange={e => setIsPublic(e.target.checked)}
                    style={{ accentColor: 'var(--gold)', width: 15, height: 15 }}
                  />
                  Show my profile to other network members
                </label>

                {error && <p style={{ fontSize: 13, color: '#b2453f' }}>{error}</p>}
                {saved && <p style={{ fontSize: 13, color: '#1f7a4d' }}>Profile saved successfully.</p>}

                <div>
                  <button type="submit" className="btn btn-primary" disabled={loading}>
                    {loading ? 'Saving…' : 'Save profile'}
                  </button>
                </div>
              </form>

              {/* Preview hint */}
              <div style={{ position: 'sticky', top: 80 }}>
                <p className="label" style={{ marginBottom: 16 }}>Profile tips</p>
                {[
                  { t: 'Be specific', d: 'A clear title and organisation help others understand who you are at a glance.' },
                  { t: 'Add a bio', d: 'Even two or three sentences significantly increase the quality of incoming requests.' },
                  { t: 'Link out', d: 'A LinkedIn or website lets people verify your background before reaching out.' },
                ].map(tip => (
                  <div key={tip.t} style={{ marginBottom: 20, paddingBottom: 20, borderBottom: '1px solid var(--rule)' }}>
                    <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 4 }}>{tip.t}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-2)', lineHeight: 1.6 }}>{tip.d}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <Footer />
    </div>
  )
}
