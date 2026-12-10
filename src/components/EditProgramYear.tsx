import { useState, type FormEvent } from 'react'
import { updateMyProfile } from '../lib/accounts'
import type { Profile } from '../types/database'
import ProgramYearFields from './ProgramYearFields'
import { ErrorNotice } from './ui'
import { Button } from './ui/button'

// My account: an approved member changes program and year level. The name is
// locked because an admin matched it to the student at approval.
export default function EditProgramYear({
  profile,
  onSaved,
  onCancel,
}: {
  profile: Profile
  onSaved: () => Promise<void>
  onCancel: () => void
}) {
  const [program, setProgram] = useState(profile.program)
  const [yearLevel, setYearLevel] = useState(String(profile.year_level))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!program || !yearLevel) return setError('Choose your program and year level.')
    setSaving(true)
    try {
      await updateMyProfile(program, Number(yearLevel))
      await onSaved()
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : ''
      setError(/offline demo/.test(message) ? message : 'Could not save your changes. Check your connection and try again.')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 grid gap-4" noValidate>
      <ProgramYearFields idPrefix="account" program={program} yearLevel={yearLevel} onProgram={setProgram} onYearLevel={setYearLevel} />
      {error && <ErrorNotice>{error}</ErrorNotice>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving…' : 'Save changes'}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
