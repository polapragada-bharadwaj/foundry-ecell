import type { ReactNode } from 'react'
import Navbar from '@/components/common/Navbar'
import Footer from '@/components/common/Footer'
import PageHeader from '@/components/common/PageHeader'

export const LEGAL_UPDATED = '11 December 2026'

/** Contact for privacy and account requests. Set CONTACT_EMAIL in the environment. */
export function ContactLine() {
  const email = process.env.CONTACT_EMAIL
  return email
    ? <a href={`mailto:${email}`} style={{ color: 'var(--text)' }}>{email}</a>
    : <>the E-Cell team at IIM Tiruchirappalli</>
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section style={{ marginTop: 40 }}>
      <h2 style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.01em', color: 'var(--text)', marginBottom: 12 }}>{title}</h2>
      {children}
    </section>
  )
}

export default function LegalPage({ title, intro, children }: { title: string; intro: ReactNode; children: ReactNode }) {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />
      <main style={{ paddingTop: 60 }}>
        <PageHeader title={title} intro={intro} />
        <div className="container page-body">
          <div className="prose">
            <p style={{ fontSize: 14, color: 'var(--text-3)' }}>Last updated {LEGAL_UPDATED}</p>
            {children}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
