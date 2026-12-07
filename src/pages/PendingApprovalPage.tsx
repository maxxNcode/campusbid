import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { ClockIcon, XCircleIcon } from '@phosphor-icons/react'

import { useAuth } from '../lib/auth-context'
import { signOut } from '../lib/accounts'
import AuthShell from '../components/AuthShell'
import { Alert, AlertDescription } from '../components/ui/alert'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'

export default function PendingApprovalPage() {
  const { profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [checking, setChecking] = useState(false)
  const [checkedAgain, setCheckedAgain] = useState(false)

  if (profile?.approval_status === 'approved') {
    return <Navigate to="/" replace />
  }

  async function handleCheckAgain() {
    setChecking(true)
    await refreshProfile()
    setChecking(false)
    setCheckedAgain(true)
  }

  async function handleSignOut() {
    await signOut().catch(() => undefined)
    navigate('/sign-in', { replace: true })
  }

  let heading = 'Account status unavailable'
  let explanation = 'We could not load your account. Check your connection and try again.'
  if (profile?.approval_status === 'pending') {
    heading = 'Your account is waiting for approval'
    explanation =
      'An admin confirms in person that you are a current UC Main Campus student. ' +
      'You can browse and trade once your account is approved. ' +
      'Do not send a student ID photo or student number through this site.'
  } else if (profile?.approval_status === 'rejected') {
    heading = 'Your account was not approved'
    explanation =
      'An admin could not confirm your student status. Speak to a CampusBid admin if you think this is a mistake.'
  }
  const pending = profile?.approval_status === 'pending'

  return (
    <AuthShell>
      {profile && (
        <Badge
          variant="outline"
          className={pending ? 'mb-3 border-amber-300 bg-amber-50 text-amber-900' : 'mb-3 border-red-300 bg-red-50 text-red-900'}
        >
          {pending ? <ClockIcon /> : <XCircleIcon />}
          Account status: {pending ? 'Pending' : 'Not approved'}
        </Badge>
      )}
      <h1 className="text-3xl font-extrabold tracking-tight">{heading}</h1>
      <p className="mt-2 text-sm">{explanation}</p>
      {profile && (
        <p className="mt-3 text-sm text-muted-foreground">
          Signed in as {profile.full_name}, {profile.program}, year {profile.year_level}.
        </p>
      )}
      {checkedAgain && pending && (
        <Alert role="status" className="mt-4">
          <AlertDescription>Still pending. Please check again later.</AlertDescription>
        </Alert>
      )}
      <div className="mt-6 flex flex-wrap gap-2">
        <Button type="button" onClick={handleCheckAgain} disabled={checking}>
          {checking ? 'Checking…' : 'Check again'}
        </Button>
        <Button type="button" variant="outline" onClick={handleSignOut}>
          Sign out
        </Button>
      </div>
    </AuthShell>
  )
}
