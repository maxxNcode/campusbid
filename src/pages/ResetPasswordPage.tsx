import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { setNewPassword } from '../lib/accounts'
import { useAuth } from '../lib/auth-context'
import AuthShell from '../components/AuthShell'
import { ErrorNotice, Field, Loading } from '../components/ui'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'

const MIN_PASSWORD_LENGTH = 8

// The recovery link from the reset email lands here already signed in
// (Supabase reads the token from the link). Without a session the link was
// missing, used or expired.
export default function ResetPasswordPage() {
  const { session, loading } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [repeat, setRepeat] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')
    if (password.length < MIN_PASSWORD_LENGTH) return setFieldError('This password is too short.')
    if (password !== repeat) return setFieldError('The two passwords do not match.')
    setFieldError('')
    setSubmitting(true)
    try {
      await setNewPassword(password)
      navigate('/dashboard', { replace: true })
    } catch (error) {
      const message = error instanceof Error ? error.message : ''
      setErrorMessage(
        /different from the old/i.test(message)
          ? 'Choose a password different from your old one.'
          : 'Could not save the new password. Try again, or request a new reset link.',
      )
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <AuthShell>
        <Loading />
      </AuthShell>
    )
  }

  if (!session) {
    return (
      <AuthShell>
        <h1 className="text-3xl font-extrabold tracking-tight">This reset link does not work</h1>
        <p className="mt-2 text-sm">It may be used already or more than an hour old. Ask for a new one.</p>
        <Button asChild size="lg" className="mt-6 w-full">
          <Link to="/forgot-password">Send a new reset link</Link>
        </Button>
      </AuthShell>
    )
  }

  return (
    <AuthShell>
      <h1 className="text-3xl font-extrabold tracking-tight">Set a new password</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">For {session.user.email}.</p>
      <form onSubmit={handleSubmit} className="grid gap-4" noValidate>
        <Field label="New password" id="reset-password" hint={`At least ${MIN_PASSWORD_LENGTH} characters.`} error={fieldError}>
          {(props) => (
            <Input
              {...props}
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          )}
        </Field>
        <Field label="Repeat new password" id="reset-password-repeat">
          {(props) => (
            <Input
              {...props}
              type="password"
              autoComplete="new-password"
              value={repeat}
              onChange={(event) => setRepeat(event.target.value)}
            />
          )}
        </Field>
        {errorMessage && <ErrorNotice>{errorMessage}</ErrorNotice>}
        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? 'Saving…' : 'Save new password'}
        </Button>
      </form>
    </AuthShell>
  )
}
