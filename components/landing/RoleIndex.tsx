import Link from 'next/link'
import Arrow from '@/components/common/Arrow'
import { ROLE_LABELS, ROLE_DESCRIPTIONS } from '@/lib/utils'

const roles = ['INVESTOR', 'FOUNDER', 'STUDENT', 'FACULTY', 'ALUMNI', 'PARTNER'] as const

// The six stakeholder journeys as a ruled index rather than a grid of cards:
// they are equivalent choices, so they read best as a list you scan.
export default function RoleIndex() {
  return (
    <ul className="roles" data-reveal="stagger">
      {roles.map((role, i) => (
        <li key={role} style={{ '--i': i } as React.CSSProperties}>
          <Link href="/register" className="role">
            <span className="role-name">{ROLE_LABELS[role]}</span>
            <span className="role-arrow"><Arrow size={18} /></span>
            <span className="role-desc l-body">{ROLE_DESCRIPTIONS[role]}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
