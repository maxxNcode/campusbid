import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { ClockIcon, XCircleIcon } from '@phosphor-icons/react'

import { useAuth } from '../lib/auth-context'
import { signOut } from '../lib/accounts'
import AuthShell from '../components/AuthShell'
import ReapplyForm from '../components/ReapplyForm'
import { Alert, AlertDescription } from '../components/ui/alert'
import { Badge } from '../components/ui/badge'
import { Button } from '../components/ui/button'

export default function PendingApprovalPage() {
  const { profile, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [checking, setChecking] = useState(false)
  const [checkedAgain, setCheckedAgain] = useState(false)
  const [reapplied, setReapplied] = useState(false)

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
    explanation = profile.rejection_reason
      ? 'An admin could not confirm your student status. Their reason is below.'
      : 'An admin could not confirm your student status. Speak to a CampusBid admin if you think this is a mistake.'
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
      {profile?.approval_status === 'rejected' && profile.rejection_reason && (
        <figure className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-950">
          <figcaption className="font-semibold">Reason from the admin</figcaption>
          <blockquote className="mt-1 break-words whitespace-pre-line">{profile.rejection_reason}</blockquote>
        </figure>
      )}
      {profile && (
        <p className="mt-3 text-sm text-muted-foreground">
          Signed in as {profile.full_name}, {profile.program}, year {profile.year_level}.
        </p>
      )}
      {profile?.approval_status === 'rejected' && (
        <ReapplyForm
          profile={profile}
          onDone={async () => {
            await refreshProfile()
            setReapplied(true)
          }}
        />
      )}
      {reapplied && pending && (
        <Alert role="status" className="mt-4">
          <AlertDescription>Sent. Your account is back in the queue for an admin to review.</AlertDescription>
        </Alert>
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
