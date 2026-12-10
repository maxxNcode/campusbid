import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { signIn } from '../lib/accounts'
import { demoAccounts, demoMode } from '../lib/demo'
import AuthShell from '../components/AuthShell'
import { ErrorNotice, Field } from '../components/ui'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'

export default function SignInPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')
    setSubmitting(true)
    try {
      await signIn(email.trim(), password)
      navigate('/dashboard', { replace: true })
    } catch (error) {
      setErrorMessage(
        error instanceof Error && error.message === 'Invalid login credentials'
          ? 'The email or password is incorrect.'
          : 'Sign in failed. Check your connection and try again.',
      )
      setSubmitting(false)
    }
  }

  return (
    <AuthShell>
      <h1 className="text-3xl font-extrabold tracking-tight">Sign in</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">Use the email you registered with.</p>
      <form onSubmit={handleSubmit} className="grid gap-4">
        <Field label="Email" id="sign-in-email">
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
        <Field label="Password" id="sign-in-password">
          {(props) => (
            <Input
              {...props}
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          )}
        </Field>
        {!demoMode && (
          <p className="-mt-2 text-right text-sm">
            <Link to="/forgot-password" className="font-medium text-primary underline-offset-4 hover:underline">
              Forgot password?
            </Link>
          </p>
        )}
        {errorMessage && <ErrorNotice>{errorMessage}</ErrorNotice>}
        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
      {demoMode && (
        <section className="mt-6 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950" aria-labelledby="demo-accounts-heading">
          <h2 id="demo-accounts-heading" className="font-semibold">
            Demo accounts (offline demo mode only)
          </h2>
          <p className="mt-1 mb-2">Any password works here, because nothing is checked against a real account.</p>
          <ul className="space-y-1">
            {demoAccounts().map((account) => (
              <li key={account.id}>
                <Button
                  type="button"
                  variant="link"
                  className="h-auto p-0 text-amber-950 underline"
                  onClick={() => {
                    setEmail(account.email)
                    setPassword('demo')
                  }}
                >
                  {account.email}
                </Button>{' '}
                {account.name}, {account.status}
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="mt-6 text-center text-sm">
        New to CampusBid?{' '}
        <Link to="/register" className="font-medium text-primary underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>
    </AuthShell>
  )
}
