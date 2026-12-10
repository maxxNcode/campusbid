import { useState, type FormEvent } from 'react'
import { reapplyAccount } from '../lib/accounts'
import type { Profile } from '../types/database'
import ProgramYearFields from './ProgramYearFields'
import { ErrorNotice, Field } from './ui'
import { Button } from './ui/button'
import { Input } from './ui/input'

// Shown to a rejected applicant: correct the details and go back to pending.
export default function ReapplyForm({ profile, onDone }: { profile: Profile; onDone: () => Promise<void> }) {
  const [fullName, setFullName] = useState(profile.full_name)
  const [program, setProgram] = useState(profile.program)
  const [yearLevel, setYearLevel] = useState(String(profile.year_level))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (fullName.trim().length < 2) return setError('Enter your full name as it appears on your student ID.')
    if (!program || !yearLevel) return setError('Choose your program and year level.')
    setSaving(true)
    try {
      await reapplyAccount({ fullName: fullName.trim(), program, yearLevel: Number(yearLevel) })
      await onDone()
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : ''
      setError(
        /offline demo/.test(message)
          ? message
          : /Only a rejected account/.test(message)
            ? 'This account is no longer rejected. Use Check again to see its status.'
            : 'Could not send your application. Check your connection and try again.',
      )
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 grid gap-4 rounded-lg border p-4" noValidate>
      <div>
        <h2 className="font-semibold">Apply again</h2>
        <p className="text-sm text-muted-foreground">
          Correct your details, then send them for review. An admin will check them in person again.
        </p>
      </div>
      <Field label="Full name" id="reapply-name" hint="As it appears on your student ID.">
        {(props) => (
          <Input {...props} autoComplete="name" maxLength={100} value={fullName} onChange={(event) => setFullName(event.target.value)} />
        )}
      </Field>
      <ProgramYearFields idPrefix="reapply" program={program} yearLevel={yearLevel} onProgram={setProgram} onYearLevel={setYearLevel} />
      {error && <ErrorNotice>{error}</ErrorNotice>}
      <Button type="submit" disabled={saving}>
        {saving ? 'Sending…' : 'Send for review again'}
      </Button>
    </form>
  )
}
