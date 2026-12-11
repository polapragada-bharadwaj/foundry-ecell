import Link from 'next/link'
import BrandMark from '@/components/common/BrandMark'

const links = [
  { label: 'Opportunities', href: '/opportunities' },
  { label: 'People', href: '/people' },
  { label: 'Dashboard', href: '/dashboard' },
  { label: 'Join the network', href: '/register' },
]

export default function Footer() {
  return (
    <footer className="inverse site-footer">
      <div className="container">
        <div className="site-footer-top">
          <div className="site-footer-brand">
            <BrandMark height={48} onDark />
            <div>
              <div className="site-footer-name">E-Cell</div>
              <div className="site-footer-sub">IIM TIRUCHIRAPPALLI</div>
            </div>
          </div>
          <ul className="site-footer-links">
            {links.map(l => (
              <li key={l.href}>
                <Link href={l.href} className="nav-link">{l.label}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="site-footer-base">
          <span>Entrepreneurship Cell, IIM Tiruchirappalli</span>
          <span>
            Stakeholder collaboration portal · Foundry ·{' '}
            <Link href="/privacy" className="nav-link">Privacy</Link> ·{' '}
            <Link href="/terms" className="nav-link">Terms</Link>
          </span>
        </div>
      </div>
    </footer>
  )
}
