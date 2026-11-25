import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { getConnections } from '@/lib/connections'
import NetworkClient from './NetworkClient'

export const dynamic = 'force-dynamic'

export default async function NetworkPage() {
  const session = await getSession()
  if (!session.isLoggedIn || !session.userId) redirect('/login')

  const connections = await getConnections(session.userId)
  return <NetworkClient connections={connections} />
}
