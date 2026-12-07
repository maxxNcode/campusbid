import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { registerAccount } from '../lib/accounts'
import { PROGRAMS, YEAR_LEVELS } from '../lib/programs'
import AuthShell from '../components/AuthShell'
import { ErrorNotice, Field, NativeSelect } from '../components/ui'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'

const MIN_PASSWORD_LENGTH = 8

type FormErrors = Partial<Record<'fullName' | 'email' | 'password' | 'program' | 'yearLevel', string>>

const linkClass = 'font-medium text-primary underline-offset-4 hover:underline'

export default function RegisterPage() {
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [program, setProgram] = useState('')
  const [yearLevel, setYearLevel] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({})
  const [errorMessage, setErrorMessage] = useState('')
  const [confirmationSent, setConfirmationSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  function validate(): FormErrors {
    const errors: FormErrors = {}
    if (fullName.trim().length < 2) errors.fullName = 'Enter your full name.'
    if (!email.includes('@')) errors.email = 'Enter a valid email address.'
    if (password.length < MIN_PASSWORD_LENGTH) {
      errors.password = 'This password is too short.'
    }
    if (!program) errors.program = 'Choose your program.'
    if (!yearLevel) errors.yearLevel = 'Choose your year level.'
    return errors
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')
    const errors = validate()
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    try {
      const result = await registerAccount({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        program,
        yearLevel: Number(yearLevel),
      })
      if (result.session) {
        navigate('/', { replace: true })
      } else {
        // Only happens if email confirmation is switched on in Supabase.
        setConfirmationSent(true)
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error && /already registered/i.test(error.message)
          ? 'An account with this email already exists. Sign in instead.'
          : 'Registration failed. Check your details and try again.',
      )
    }
    setSubmitting(false)
  }

  if (confirmationSent) {
    return (
      <AuthShell>
        <h1 className="text-3xl font-extrabold tracking-tight">Check your email</h1>
        <p className="mt-2 mb-4 text-sm">Open the confirmation link we sent to {email.trim()}, then sign in.</p>
        <Link to="/sign-in" className={linkClass}>
          Go to sign in
        </Link>
      </AuthShell>
    )
  }

  return (
    <AuthShell>
      <h1 className="text-3xl font-extrabold tracking-tight">Create an account</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">
        New accounts start as pending. An admin confirms your student status in person before you can browse or trade.
      </p>
      <form onSubmit={handleSubmit} noValidate className="grid gap-4">
        <Field label="Full name" id="register-name" error={fieldErrors.fullName}>
          {(props) => <Input {...props} autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} />}
        </Field>
        <Field label="Email" id="register-email" error={fieldErrors.email}>
          {(props) => (
            <Input {...props} type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
          )}
        </Field>
        <Field
          label="Password"
          id="register-password"
          hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
          error={fieldErrors.password}
        >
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
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Program" id="register-program" error={fieldErrors.program}>
            {(props) => (
              <NativeSelect {...props} value={program} onChange={(event) => setProgram(event.target.value)}>
                <option value="">Choose a program</option>
                {PROGRAMS.map((programName) => (
                  <option key={programName} value={programName}>
                    {programName}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field label="Year level" id="register-year" error={fieldErrors.yearLevel}>
            {(props) => (
              <NativeSelect {...props} value={yearLevel} onChange={(event) => setYearLevel(event.target.value)}>
                <option value="">Choose a year level</option>
                {YEAR_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    Year {level}
                  </option>
                ))}
              </NativeSelect>
            )}
          </Field>
        </div>
        {errorMessage && <ErrorNotice>{errorMessage}</ErrorNotice>}
        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm">
        Already registered?{' '}
        <Link to="/sign-in" className={linkClass}>
          Sign in
        </Link>
      </p>
    </AuthShell>
  )
}
