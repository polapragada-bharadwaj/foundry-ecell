'use client'

import { useRouter } from 'next/navigation'

export default function SignOutButton() {
  const router = useRouter()
  return (
    <button
      className="btn btn-ghost"
      onClick={async () => {
        await fetch('/api/auth/logout', { method: 'POST' })
        router.push('/')
        router.refresh()
      }}
    >
      Sign out
    </button>
  )
}
