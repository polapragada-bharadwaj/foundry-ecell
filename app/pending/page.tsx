import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { ROLE_LABELS } from '@/lib/utils'
import BrandMark from '@/components/common/BrandMark'
import SignOutButton from './SignOutButton'

export const dynamic = 'force-dynamic'

export default async function PendingPage() {
  const session = await getSession()
  if (session.isLoggedIn) redirect('/dashboard')
  if (!session.pendingApproval) redirect('/login')

  const profile = await prisma.profile.findUnique({ where: { userId: session.userId }, select: { displayName: true } })

  return (
    <div className="auth-shell">
      <div className="inverse auth-brand">
        <Link href="/" className="auth-brand-link">
          <BrandMark height={52} onDark priority />
          <span>
            <span className="site-footer-name" style={{ display: 'block' }}>E-Cell</span>
            <span className="site-footer-sub" style={{ display: 'block' }}>IIM TIRUCHIRAPPALLI</span>
          </span>
        </Link>
        <p className="auth-tagline">Think · Pitch · Build · Connect</p>
      </div>

      <main className="auth-main">
        <div className="auth-form-wrap">
          <h2 className="auth-form-title">Thanks{profile?.displayName ? `, ${profile.displayName.split(' ')[0]}` : ''}. You’re on the list.</h2>
          <p style={{ fontSize: 15, color: 'var(--text-2)', lineHeight: 1.6 }}>
            You signed up as <strong>{ROLE_LABELS[session.primaryRole ?? ''] ?? session.primaryRole}</strong> with {session.email}.
            The E-Cell team reviews every external account before it can use Foundry. Once you’re approved, just come back. You’ll go straight to your dashboard.
          </p>
          <div style={{ marginTop: 28 }}>
            <SignOutButton />
          </div>
        </div>
      </main>
    </div>
  )
}
