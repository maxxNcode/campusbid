import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { fetchMeetupPlaces, requestErrorMessage, sendPurchaseRequest } from '../lib/requests'
import {
  MAX_NOTE_LENGTH,
  manilaLocalToIso,
  requestDraftProblems,
  type RequestDraft,
  type RequestDraftErrors,
} from '../lib/request-rules'
import type { MeetupPlace } from '../types/database'
import { ErrorNotice, Field, Loading, NativeSelect } from './ui'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Textarea } from './ui/textarea'

type Props = { listingId: number; priceText: string }

export default function RequestForm({ listingId, priceText }: Props) {
  const navigate = useNavigate()
  const [places, setPlaces] = useState<MeetupPlace[] | null>(null)
  const [placesFailed, setPlacesFailed] = useState(false)
  const [draft, setDraft] = useState<RequestDraft>({ note: '', place: '', meetupAt: '' })
  const [errors, setErrors] = useState<RequestDraftErrors>({})
  const [formError, setFormError] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    fetchMeetupPlaces().then(setPlaces, () => setPlacesFailed(true))
  }, [])

  function change(field: keyof RequestDraft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }))
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setFormError('')
    const problems = requestDraftProblems(draft)
    setErrors(problems)
    if (Object.keys(problems).length > 0) return
    const iso = manilaLocalToIso(draft.meetupAt)
    if (!iso) return
    setSending(true)
    try {
      const request = await sendPurchaseRequest(listingId, draft.note, draft.place, iso)
      navigate(`/requests/${request.id}`, { state: { sent: true } })
    } catch (error) {
      setFormError(requestErrorMessage(error as { code?: string; message: string }))
      setSending(false)
    }
  }

  if (placesFailed) return <ErrorNotice>Could not load the meetup places. Reload the page.</ErrorNotice>
  if (!places) return <Loading>Loading the request form…</Loading>

  return (
    <form onSubmit={submit} noValidate aria-labelledby="request-heading" className="space-y-4">
      <div>
        <h2 className="text-base font-semibold" id="request-heading">
          Request to buy
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          The seller sees the price you saw ({priceText}). Payment and handover happen in person, outside the app. You can
          have one open request per item.
        </p>
      </div>
      {formError && <ErrorNotice>{formError}</ErrorNotice>}

      <Field
        id="request-place"
        label="Meetup place"
        hint="Suggested public spots on campus. Check the item before you pay."
        error={errors.place}
      >
        {(props) => (
          <NativeSelect {...props} value={draft.place} onChange={(event) => change('place', event.target.value)}>
            <option value="">Choose a place…</option>
            {places.map((place) => (
              <option key={place.id} value={place.name}>
                {place.name}
              </option>
            ))}
          </NativeSelect>
        )}
      </Field>

      <Field
        id="request-time"
        label="Meetup date and time (Manila time)"
        hint="Start between 7:00 AM and 8:00 PM (8:00 PM is the latest start), within the next 30 days."
        error={errors.meetupAt}
      >
        {(props) => (
          <Input {...props} type="datetime-local" value={draft.meetupAt} onChange={(event) => change('meetupAt', event.target.value)} />
        )}
      </Field>

      <Field id="request-note" label="Note to the seller (optional)" error={errors.note}>
        {(props) => (
          <Textarea
            {...props}
            rows={3}
            maxLength={MAX_NOTE_LENGTH + 50}
            placeholder="Hi! Is it still available?"
            value={draft.note}
            onChange={(event) => change('note', event.target.value)}
          />
        )}
      </Field>

      <Button type="submit" className="h-11 w-full rounded-full text-[15px]" size="lg" disabled={sending}>
        {sending ? 'Sending…' : 'Send request'}
      </Button>
    </form>
  )
}
