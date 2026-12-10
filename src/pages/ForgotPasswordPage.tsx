import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { requestPasswordReset } from '../lib/accounts'
import AuthShell from '../components/AuthShell'
import { ErrorNotice, Field, SuccessNotice } from '../components/ui'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')
    setSubmitting(true)
    try {
      await requestPasswordReset(email.trim())
      setSent(true)
    } catch (error) {
      const message = error instanceof Error ? error.message : ''
      setErrorMessage(
        /rate limit|too many/i.test(message)
          ? 'Too many reset emails were sent recently. Wait an hour and try again, or ask a CampusBid admin.'
          : /offline demo/.test(message)
            ? message
            : 'Could not send the reset email. Check your connection and try again.',
      )
    }
    setSubmitting(false)
  }

  return (
    <AuthShell>
      <h1 className="text-3xl font-extrabold tracking-tight">Reset your password</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">
        Enter the email you registered with. We will send a link to set a new password.
      </p>
      {sent ? (
        <SuccessNotice>
          If an account uses {email.trim()}, a reset link is on its way. Open it on this device within an hour. Check
          your spam folder if it does not arrive.
        </SuccessNotice>
      ) : (
        <form onSubmit={handleSubmit} className="grid gap-4">
          <Field label="Email" id="forgot-email">
            {(props) => (
              <Input
                {...props}
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            )}
          </Field>
          {errorMessage && <ErrorNotice>{errorMessage}</ErrorNotice>}
          <Button type="submit" size="lg" className="w-full" disabled={submitting}>
            {submitting ? 'Sending…' : 'Send reset link'}
          </Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm">
        Remembered it?{' '}
        <Link to="/sign-in" className="font-medium text-primary underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </p>
    </AuthShell>
  )
}
