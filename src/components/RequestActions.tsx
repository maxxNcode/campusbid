import { useState } from 'react'
import {
  acceptPurchaseRequest,
  cancelPurchaseRequest,
  completePurchaseRequest,
  declinePurchaseRequest,
  requestErrorMessage,
} from '../lib/requests'
import { reasonProblem } from '../lib/request-rules'
import type { PurchaseRequest } from '../types/database'
import { useConfirm } from './use-confirm'
import { AlertTriangleIcon } from 'lucide-react'
import { Alert, AlertDescription } from './ui/alert'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'

type Props = {
  request: PurchaseRequest
  role: 'buyer' | 'seller'
  itemTitle: string
  // Called after every attempt, so the page reloads and shows the real state
  // even when the click was stale. The buttons stay disabled until the page
  // has the fresh data, so no stale action is offered in between.
  onDone: (outcome: { ok: boolean; message: string }) => void | Promise<void>
}

export default function RequestActions({ request, role, itemTitle, onDone }: Props) {
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')
  const [busy, setBusy] = useState<'' | 'accept' | 'decline' | 'complete' | 'cancel'>('')
  const [openedAt] = useState(() => Date.now())
  const [confirm, dialog] = useConfirm()
  const fieldId = `reason-${request.id}`

  async function run(kind: typeof busy, action: () => Promise<unknown>, success: string) {
    setBusy(kind)
    let outcome: { ok: boolean; message: string }
    try {
      await action()
      setReason('')
      outcome = { ok: true, message: success }
    } catch (error) {
      outcome = { ok: false, message: requestErrorMessage(error as { code?: string; message: string }) }
    }
    try {
      await onDone(outcome)
    } finally {
      setBusy('')
    }
  }

  async function accept() {
    const ok = await confirm({
      title: 'Accept this request?',
      body: (
        <p>
          “{itemTitle}” becomes reserved for this buyer, and your other pending requests for it are declined.
        </p>
      ),
      confirmLabel: 'Accept request',
    })
    if (ok) run('accept', () => acceptPurchaseRequest(request.id), 'Request accepted. The item is reserved.')
  }

  async function decline() {
    if (reasonProblem(reason) && reason.trim() !== '') {
      setReasonError(reasonProblem(reason) ?? '')
      return
    }
    setReasonError('')
    const ok = await confirm({
      title: 'Decline this request?',
      body: <p>The buyer cannot send another request for “{itemTitle}”.</p>,
      confirmLabel: 'Decline request',
      danger: true,
    })
    if (ok) run('decline', () => declinePurchaseRequest(request.id, reason), 'Request declined.')
  }

  async function cancel() {
    // Only an accepted arrangement needs a reason; a pending request can be
    // cancelled without one, but a reason that is typed must still be valid.
    const needsReason = request.status === 'accepted'
    const problem = needsReason || reason.trim() !== '' ? reasonProblem(reason) : null
    setReasonError(problem ?? '')
    if (problem) return
    const accepted = request.status === 'accepted'
    const ok = await confirm({
      title: accepted ? 'Cancel this arrangement?' : 'Cancel your request?',
      body: accepted ? (
        <p>The meetup is called off and “{itemTitle}” becomes available again.</p>
      ) : (
        <p>You cannot send another request for “{itemTitle}”.</p>
      ),
      confirmLabel: accepted ? 'Cancel arrangement' : 'Cancel request',
      cancelLabel: 'Keep it',
      danger: true,
    })
    if (ok) run('cancel', () => cancelPurchaseRequest(request.id, reason), 'Request cancelled.')
  }

  async function complete() {
    const ok = await confirm({
      title: 'Mark as handed over?',
      body: (
        <p>
          Do this only after the buyer has the item and you have been paid. The request is completed and “{itemTitle}”
          is marked sold. This cannot be undone.
        </p>
      ),
      confirmLabel: 'Yes, handed over',
    })
    if (ok) run('complete', () => completePurchaseRequest(request.id), 'Handover recorded. The item is sold.')
  }

  const buyerCanCancel = role === 'buyer' && (request.status === 'pending' || request.status === 'accepted')
  const sellerPending = role === 'seller' && request.status === 'pending'
  const sellerAccepted = role === 'seller' && request.status === 'accepted'
  if (!buyerCanCancel && !sellerPending && !sellerAccepted) return null

  const meetupPassed = sellerPending && new Date(request.meetup_at).getTime() <= openedAt
  const reasonLabel = sellerPending
    ? 'Reason for declining (optional)'
    : request.status === 'pending'
      ? 'Reason for cancelling (optional)'
      : 'Reason for cancelling (needed to cancel)'
  const label = (kind: typeof busy, idle: string, working: string) => (busy === kind ? working : idle)

  return (
    <div className="mt-4 space-y-3 border-t pt-4">
      {dialog}
      {meetupPassed && (
        <Alert role="note" className="border-amber-300 bg-amber-50 text-amber-950">
          <AlertTriangleIcon />
          <AlertDescription className="text-amber-950">
            The meetup time for this request has passed, so it cannot be accepted. Decline it and ask the buyer for new times.
          </AlertDescription>
        </Alert>
      )}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
        <div className="grid min-w-0 flex-1 gap-1.5">
          <Label htmlFor={fieldId}>{reasonLabel}</Label>
          <Input
            id={fieldId}
            type="text"
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            aria-invalid={reasonError ? true : undefined}
            aria-describedby={reasonError ? `${fieldId}-error` : undefined}
          />
          {reasonError && (
            <p id={`${fieldId}-error`} className="text-sm font-medium text-destructive">
              {reasonError}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2 lg:mb-[1px]">
          {sellerPending && (
            <>
              {!meetupPassed && (
                <Button type="button" onClick={accept} disabled={busy !== ''}>
                  {label('accept', 'Accept request', 'Accepting…')}
                </Button>
              )}
              <Button type="button" variant="outline" className={dangerOutline} onClick={decline} disabled={busy !== ''}>
                {label('decline', 'Decline request', 'Declining…')}
              </Button>
            </>
          )}
          {sellerAccepted && (
            <Button type="button" onClick={complete} disabled={busy !== ''}>
              {label('complete', 'Mark as handed over', 'Saving…')}
            </Button>
          )}
          {(buyerCanCancel || sellerAccepted) && (
            <Button type="button" variant="outline" className={dangerOutline} onClick={cancel} disabled={busy !== ''}>
              {label('cancel', role === 'seller' ? 'Cancel arrangement' : 'Cancel request', 'Cancelling…')}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

const dangerOutline = 'border-destructive/40 text-destructive hover:bg-destructive/5 hover:text-destructive'
