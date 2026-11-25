import Link from 'next/link'
import type { ReactNode } from 'react'
import Arrow from '@/components/common/Arrow'

interface PageHeaderProps {
  title: ReactNode
  intro?: ReactNode
  back?: { href: string; label: string }
  /** Right-aligned actions (e.g. a primary button). */
  actions?: ReactNode
}

// One header for every app page, so moving from the landing page into the app
// keeps the same type scale and edges. The heading speaks for itself: no
// label/kicker above it.
export default function PageHeader({ title, intro, back, actions }: PageHeaderProps) {
  return (
    <header className="page-header">
      <div className="container">
        {back && (
          <Link href={back.href} className="page-back">
            <Arrow direction="left" size={13} />
            <span>{back.label}</span>
          </Link>
        )}
        <div className="page-header-inner">
          <div>
            <h1 className="page-title">{title}</h1>
            {intro && <p className="page-intro">{intro}</p>}
          </div>
          {actions}
        </div>
      </div>
    </header>
  )
}
