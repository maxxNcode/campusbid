import { useState, type FormEvent } from 'react'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './ui/alert-dialog'
import { Button } from './ui/button'
import { Textarea } from './ui/textarea'
import { Field } from './ui'

export const MIN_REASON = 3
export const MAX_REASON = 500

// Asks the admin why an applicant is rejected. The applicant sees this text on
// their "not approved" screen, so it should say what to fix.
export default function RejectReasonDialog({
  name,
  details,
  onClose,
}: {
  name: string
  details: string
  onClose: (reason: string | null) => void
}) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const clean = reason.trim()
    if (clean.length < MIN_REASON) return setError('Write a short reason the applicant can act on.')
    if (clean.length > MAX_REASON) return setError(`Keep it under ${MAX_REASON} characters.`)
    onClose(clean)
  }

  return (
    <AlertDialog open onOpenChange={(open) => !open && onClose(null)}>
      <AlertDialogContent>
        <form onSubmit={handleSubmit} className="grid gap-4" noValidate>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject {name}?</AlertDialogTitle>
            <AlertDialogDescription>{details} They will see your reason and can correct their details and apply again.</AlertDialogDescription>
          </AlertDialogHeader>
          <Field
            label="Reason (shown to the applicant)"
            id="reject-reason"
            hint="For example: the name does not match your student ID."
            error={error}
          >
            {(props) => (
              <Textarea
                {...props}
                autoFocus
                required
                maxLength={MAX_REASON}
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value)
                  setError('')
                }}
              />
            )}
          </Field>
          <AlertDialogFooter>
            <AlertDialogCancel type="button" onClick={() => onClose(null)}>Go back</AlertDialogCancel>
            <Button type="submit" variant="destructive">Reject</Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
