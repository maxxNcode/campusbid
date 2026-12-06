import { useState } from 'react'
import { useNavigate } from 'react-router'
import { demoAccounts, demoCurrentUserId, resetDemoData, switchDemoAccount } from '../lib/demo'
import { useAuth } from '../lib/auth-context'
import { Button } from './ui/button'
import { useConfirm } from './use-confirm'

// Shown on every page in offline demo mode (npm run demo), so it cannot be
// mistaken for the real app.
export default function DemoBanner() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const [message, setMessage] = useState('')
  const [confirm, dialog] = useConfirm()
  const accounts = demoAccounts()
  const current = session ? demoCurrentUserId() ?? '' : ''

  function handleSwitch(userId: string) {
    switchDemoAccount(userId || null)
    setMessage('')
    navigate(userId ? '/' : '/sign-in', { replace: true })
  }

  async function handleReset() {
    const ok = await confirm({
      title: 'Reset the demo data?',
      body: <p>Everything made in this demo is removed and the example data comes back.</p>,
      confirmLabel: 'Reset demo data',
      danger: true,
    })
    if (!ok) return
    resetDemoData()
    setMessage('Demo data reset. Sign in again.')
    navigate('/sign-in', { replace: true })
  }

  return (
    <div className="bg-foreground text-background" role="region" aria-label="Offline demo mode">
      {dialog}
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-2 text-sm sm:px-6">
        <strong className="mr-auto font-medium">
          Offline demo mode: data is saved only in this browser, not in the CampusBid database.
        </strong>
        <label htmlFor="demo-account" className="sr-only">
          Switch demo account
        </label>
        <select
          id="demo-account"
          className="h-8 max-w-full rounded-md border border-background/30 bg-foreground px-2 text-sm text-background outline-none focus-visible:ring-2 focus-visible:ring-background"
          value={current}
          onChange={(event) => handleSwitch(event.target.value)}
        >
          <option value="">Switch account: signed out</option>
          {accounts.map((account) => (
            <option key={account.id} value={account.id}>
              {account.name} ({account.email}, {account.status})
            </option>
          ))}
        </select>
        <Button size="sm" variant="secondary" onClick={handleReset}>
          Reset demo data
        </Button>
        {message && (
          <span role="status" className="w-full">
            {message}
          </span>
        )}
      </div>
    </div>
  )
}
