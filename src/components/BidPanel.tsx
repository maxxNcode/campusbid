import { useEffect, useState, type FormEvent } from 'react'
import { GavelIcon, TimerIcon } from '@phosphor-icons/react'
import { Link, useNavigate } from 'react-router'
import { acceptWinningBid, fetchBids, placeBid } from '../lib/bids'
import { formatManilaDateTime } from '../lib/format'
import { biddingEnded, formatPeso, minimumNextBid, priceProblem, shortName, timeLeft } from '../lib/listing-rules'
import { fetchListing, fetchMemberNames } from '../lib/listings'
import { fetchMeetupPlaces, requestErrorMessage } from '../lib/requests'
import { manilaLocalToIso, requestDraftProblems, type RequestDraftErrors } from '../lib/request-rules'
import type { Bid, Listing, MeetupPlace } from '../types/database'
import { ErrorNotice, Field, Loading, NativeSelect, SuccessNotice } from './ui'
import { Button } from './ui/button'
import { Input } from './ui/input'

const REFRESH_MS = 8000

// Re-renders every second so the countdown moves.
function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  return now
}

// Live state of a bid listing: the listing row and its bids, refreshed every
// few seconds so an outbid shows up without a reload.
function useLiveBids(initial: Listing) {
  const [listing, setListing] = useState(initial)
  const [bids, setBids] = useState<Bid[] | null>(null)
  const [names, setNames] = useState<Map<string, string>>(new Map())

  async function refresh() {
    const [fresh, rows] = await Promise.all([fetchListing(initial.id), fetchBids(initial.id)])
    if (fresh) setListing(fresh)
    setBids(rows)
    setNames(await fetchMemberNames(rows.map((bid) => bid.bidder_id)))
  }

  useEffect(() => {
    refresh().catch(() => setBids((current) => current ?? []))
    const timer = window.setInterval(() => refresh().catch(() => {}), REFRESH_MS)
    return () => window.clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial.id])

  return { listing, bids, names, refresh }
}

export default function BidPanel({ initial, userId, isOwner }: { initial: Listing; userId?: string; isOwner: boolean }) {
  const { listing, bids, names, refresh } = useLiveBids(initial)
  const now = useNow()
  const ended = biddingEnded(listing, now)
  const left = listing.bid_ends_at ? timeLeft(listing.bid_ends_at, now) : null
  const hasBids = listing.bid_count > 0
  const leading = !!userId && listing.high_bidder_id === userId
  const iBid = !!userId && !!bids?.some((bid) => bid.bidder_id === userId)

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 rounded-box border border-base-300 bg-base-200 p-4">
        <div>
          <p className="text-sm text-muted-foreground">{hasBids ? 'Current bid' : 'Starting bid'}</p>
          <p className="text-[2rem] leading-none font-bold tracking-tight tabular-nums" aria-live="polite">
            {formatPeso(hasBids ? Number(listing.current_bid) : Number(listing.starting_bid))}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {listing.bid_count} {listing.bid_count === 1 ? 'bid' : 'bids'}
          </p>
        </div>
        <div className="text-right">
          <p className="flex items-center justify-end gap-1 text-sm text-muted-foreground">
            <TimerIcon className="size-4" weight="duotone" aria-hidden="true" /> {ended ? 'Bidding ended' : 'Ends in'}
          </p>
          <p className="text-xl font-bold tabular-nums">{left ?? '—'}</p>
          {listing.bid_ends_at && <p className="mt-1 text-xs text-muted-foreground">{formatManilaDateTime(listing.bid_ends_at)}</p>}
        </div>
      </div>

      {!isOwner && iBid && listing.status === 'active' && (
        <p className={leading ? 'alert alert-soft alert-success text-sm font-medium text-emerald-900' : 'alert alert-soft alert-warning text-sm font-medium text-amber-950'}>
          {leading
            ? ended
              ? 'You have the winning bid. The seller will set up the meetup.'
              : 'You are the highest bidder.'
            : ended
              ? 'You were outbid. Bidding has ended.'
              : 'You have been outbid. Bid again to take the lead.'}
        </p>
      )}

      {listing.status === 'active' &&
        (isOwner ? (
          <OwnerClose listing={listing} ended={ended} winnerName={listing.high_bidder_id ? names.get(listing.high_bidder_id) : undefined} />
        ) : !ended ? (
          <BidForm listing={listing} leading={leading} onPlaced={refresh} />
        ) : null)}

      <section aria-labelledby="bid-history-heading">
        <h2 id="bid-history-heading" className="mb-2 flex items-center gap-2 font-semibold">
          <GavelIcon className="size-4 text-brand" aria-hidden="true" /> Bid history
        </h2>
        {bids === null ? (
          <Loading variant="list">Loading bids…</Loading>
        ) : bids.length === 0 ? (
          <p className="text-sm text-muted-foreground">No bids yet. The first bid must be at least {formatPeso(Number(listing.starting_bid))}.</p>
        ) : (
          <ol className="divide-y divide-base-300 rounded-box border border-base-300 bg-base-100 text-sm">
            {bids.map((bid, index) => (
              <li key={bid.id} className="flex items-center justify-between gap-3 px-3 py-2">
                <span className="min-w-0">
                  <span className="block truncate font-medium">
                    {bid.bidder_id === userId ? 'You' : shortName(names.get(bid.bidder_id))}
                    {index === 0 && <span className="ml-2 badge badge-xs badge-soft badge-success font-semibold text-emerald-800">Highest</span>}
                  </span>
                  <span className="block text-xs text-muted-foreground">{formatManilaDateTime(bid.created_at)}</span>
                </span>
                <span className="font-semibold tabular-nums">{formatPeso(Number(bid.amount))}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}

function BidForm({ listing, leading, onPlaced }: { listing: Listing; leading: boolean; onPlaced: () => Promise<void> }) {
  const minimum = minimumNextBid(listing)
  const [amount, setAmount] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [sending, setSending] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setDone('')
    const problem = priceProblem(amount)
    if (problem) return setError('Enter your bid in pesos, for example ' + minimum + '.')
    if (Number(amount) < minimum) return setError(`Your bid must be at least ${formatPeso(minimum)}.`)
    setSending(true)
    try {
      await placeBid(listing.id, Number(amount.trim()))
      setDone(`Your bid of ${formatPeso(Number(amount))} is in. You are the highest bidder.`)
      setAmount('')
      await onPlaced()
    } catch (caught) {
      setError(requestErrorMessage(caught as { code?: string; message: string }))
      await onPlaced().catch(() => {})
    } finally {
      setSending(false)
    }
  }

  if (leading) return done ? <SuccessNotice>{done}</SuccessNotice> : null

  return (
    <form onSubmit={submit} noValidate className="space-y-3" aria-labelledby="bid-heading">
      <h2 id="bid-heading" className="font-semibold">
        Place a bid
      </h2>
      {error && <ErrorNotice>{error}</ErrorNotice>}
      {done && <SuccessNotice>{done}</SuccessNotice>}
      <Field id="bid-amount" label={`Your bid (at least ${formatPeso(minimum)})`} hint="Bids are binding: if you win, you meet the seller and pay this amount in person.">
        {(props) => (
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3 z-10 flex items-center text-sm font-semibold text-muted-foreground" aria-hidden="true">
              ₱
            </span>
            <Input
              {...props}
              className="pl-7 font-semibold tabular-nums"
              inputMode="decimal"
              placeholder={String(minimum)}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </div>
        )}
      </Field>
      <Button type="submit" className="h-11 w-full rounded-full text-[15px]" disabled={sending}>
        {sending ? 'Placing bid…' : 'Place bid'}
      </Button>
    </form>
  )
}

// The seller's side after the end time: accept the winning bid and set the
// meetup, or relist when nobody bid.
function OwnerClose({ listing, ended, winnerName }: { listing: Listing; ended: boolean; winnerName?: string }) {
  const navigate = useNavigate()
  const [places, setPlaces] = useState<MeetupPlace[] | null>(null)
  const [place, setPlace] = useState('')
  const [meetupAt, setMeetupAt] = useState('')
  const [errors, setErrors] = useState<RequestDraftErrors>({})
  const [formError, setFormError] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    if (ended && listing.bid_count > 0) fetchMeetupPlaces().then(setPlaces, () => setPlaces([]))
  }, [ended, listing.bid_count])

  if (!ended) {
    return <p className="text-sm text-muted-foreground">Bidding is open. When it ends you can accept the highest bid here.</p>
  }
  if (listing.bid_count === 0) {
    return (
      <div className="space-y-2 text-sm">
        <p>Nobody bid on this item. Relist it with a new end time, or switch it to a fixed price.</p>
        <Button asChild className="h-10 rounded-full">
          <Link to={`/listings/${listing.id}/edit`}>Relist or switch to fixed price</Link>
        </Button>
      </div>
    )
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setFormError('')
    const problems = requestDraftProblems({ note: '', place, meetupAt })
    setErrors(problems)
    if (Object.keys(problems).length > 0) return
    const iso = manilaLocalToIso(meetupAt)
    if (!iso) return
    setSending(true)
    try {
      const request = await acceptWinningBid(listing.id, place, iso)
      navigate(`/requests/${request.id}#chat`)
    } catch (caught) {
      setFormError(requestErrorMessage(caught as { code?: string; message: string }))
      setSending(false)
    }
  }

  if (!places) return <Loading variant="list">Loading meetup places…</Loading>

  return (
    <form onSubmit={submit} noValidate className="space-y-3" aria-labelledby="accept-bid-heading">
      <h2 id="accept-bid-heading" className="font-semibold">
        Accept the winning bid
      </h2>
      <p className="text-sm text-muted-foreground">
        {shortName(winnerName)} won with {formatPeso(Number(listing.current_bid))}. Pick the meetup; the item is then reserved for them.
      </p>
      {formError && <ErrorNotice>{formError}</ErrorNotice>}
      <Field id="accept-place" label="Meetup place" error={errors.place}>
        {(props) => (
          <NativeSelect {...props} value={place} onChange={(event) => setPlace(event.target.value)}>
            <option value="">Choose a place…</option>
            {places.map((option) => (
              <option key={option.id} value={option.name}>
                {option.name}
              </option>
            ))}
          </NativeSelect>
        )}
      </Field>
      <Field id="accept-time" label="Meetup date and time (Manila time)" hint="Between 7:00 AM and 8:00 PM, within 30 days." error={errors.meetupAt}>
        {(props) => <Input {...props} type="datetime-local" value={meetupAt} onChange={(event) => setMeetupAt(event.target.value)} />}
      </Field>
      <Button type="submit" className="h-11 w-full rounded-full" disabled={sending}>
        {sending ? 'Accepting…' : `Accept ${formatPeso(Number(listing.current_bid))}`}
      </Button>
    </form>
  )
}
