import { useEffect, useState, type ReactNode } from 'react'
import { BinocularsIcon, CalendarDotsIcon, CheckIcon, HandCoinsIcon, MapPinIcon, XIcon } from '@phosphor-icons/react'

import { cn } from '@/lib/utils'
import { Link, useLocation, useParams } from 'react-router'
import { useAuth } from '../lib/auth-context'
import { formatManilaDateTime } from '../lib/format'
import { formatPeso } from '../lib/listing-rules'
import { fetchListing, fetchMemberNames, signedPhotoUrls } from '../lib/listings'
import RequestActions from '../components/RequestActions'
import ChatPanel from '../components/ChatPanel'
import { fetchRequest } from '../lib/requests'
import { EmptyState, ErrorNotice, ListingStatusBadge, Loading, Outcome, RequestStatusBadge, SuccessNotice } from '../components/ui'
import ListingPhoto from '../components/ListingPhoto'
import { SellerChip } from '../components/ListingCard'
import StockNote from '../components/StockNote'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '../components/ui/breadcrumb'
import { Button } from '../components/ui/button'
import type { Listing, PurchaseRequest } from '../types/database'

type Details = { request: PurchaseRequest; listing: Listing | null; buyerName: string; sellerName: string; photoUrl?: string }
type LoadState = { kind: 'loading' } | { kind: 'missing' } | { kind: 'error' } | { kind: 'ready'; details: Details }

// Loads the request, its listing and the two names. Row level security returns
// a request only to its buyer and the listing's seller, so a guessed id looks
// the same as a missing one.
async function loadDetails(requestId: number): Promise<LoadState> {
  try {
    const request = Number.isInteger(requestId) ? await fetchRequest(requestId) : null
    if (!request) return { kind: 'missing' }
    const listing = await fetchListing(request.listing_id)
    const names = await fetchMemberNames([request.buyer_id, ...(listing ? [listing.seller_id] : [])])
    // The photo is a nice-to-have; a failed signed URL shows the 'No photo' box.
    const photoUrl = listing?.photo_path
      ? (await signedPhotoUrls([listing.photo_path]).catch(() => new Map<string, string>())).get(listing.photo_path)
      : undefined
    return {
      kind: 'ready',
      details: {
        request,
        listing,
        buyerName: names.get(request.buyer_id) ?? 'A CampusBid member',
        sellerName: listing ? (names.get(listing.seller_id) ?? 'A CampusBid member') : 'The seller',
        photoUrl,
      },
    }
  } catch {
    return { kind: 'error' }
  }
}

export default function RequestDetailPage() {
  const { id } = useParams()
  const requestId = Number(id)
  const { session } = useAuth()
  const location = useLocation()
  const sent = (location.state as { sent?: boolean } | null)?.sent
  const [state, setState] = useState<LoadState>({ kind: 'loading' })
  const [outcome, setOutcome] = useState<{ ok: boolean; message: string } | null>(null)

  useEffect(() => {
    let cancelled = false
    loadDetails(requestId).then((next) => {
      if (!cancelled) setState(next)
    })
    return () => {
      cancelled = true
    }
  }, [requestId])

  // After an action, fetch the request again and only then show the message,
  // so the status, timeline and buttons always match it.
  async function handleDone(result: { ok: boolean; message: string }) {
    const next = await loadDetails(requestId)
    setState(next)
    setOutcome(result)
  }

  // Links to /requests/:id#chat land on the chat once the page has loaded.
  const ready = state.kind === 'ready'
  useEffect(() => {
    if (ready && location.hash === '#chat') document.getElementById('chat')?.scrollIntoView({ block: 'start' })
  }, [ready, location.hash])

  if (state.kind === 'loading') return <Loading>Loading the request…</Loading>
  if (state.kind === 'error') return <ErrorNotice>Could not load this request. Check your connection and reload.</ErrorNotice>
  if (state.kind === 'missing') {
    return (
      <EmptyState
        icon={BinocularsIcon}
        title="Request not found"
        action={
          <Button asChild>
            <Link to="/my-requests">Back to My Requests</Link>
          </Button>
        }
      >
        This request does not exist, or it is not yours to see.
      </EmptyState>
    )
  }

  const { request, listing, buyerName, sellerName, photoUrl } = state.details
  const userId = session?.user.id
  const isBuyer = request.buyer_id === userId
  const priceChanged = listing !== null && Number(listing.price) !== Number(request.price_seen)
  const steps = timeline(request, isBuyer)
  const otherName = isBuyer ? sellerName : buyerName

  return (
    <article>
      {sent && request.status === 'pending' && !outcome && (
        <SuccessNotice>Your request is sent. The seller can accept or decline it.</SuccessNotice>
      )}
      {outcome && <Outcome outcome={outcome} />}

      <Breadcrumb className="mb-4">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to={isBuyer ? '/my-requests' : '/requests-received'}>{isBuyer ? 'My Requests' : 'Requests Received'}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem className="min-w-0">
            <BreadcrumbPage className="truncate">Request #{request.id}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <header className="surface mb-6 flex flex-wrap items-center gap-4 rounded-2xl p-4 sm:p-5">
        {listing && (
          <ListingPhoto url={photoUrl} title={listing.title} className="size-16 shrink-0 rounded-xl sm:size-20" />
        )}
        <div className="min-w-0 flex-1 basis-56">
          <p className="text-sm text-muted-foreground">
            {isBuyer ? 'Your request to ' : 'Request from '}
            <span className="font-medium text-foreground">{otherName}</span>
          </p>
          <h1 className="mt-0.5 text-xl leading-tight font-bold break-words sm:text-2xl">
            <span className="sr-only">Request for </span>
            {listing ? listing.title : 'An item'}
          </h1>
          <p className="mt-1 text-sm">
            <span className="font-semibold tabular-nums">{formatPeso(request.price_seen)}</span>
            <span className="text-muted-foreground"> price seen</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Request</span>
          <RequestStatusBadge status={request.status} />
          {listing && (
            <>
              <span className="ml-1 text-sm text-muted-foreground">Listing</span>
              <ListingStatusBadge status={listing.status} />
            </>
          )}
        </div>
      </header>

      <ProgressStepper request={request} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <section
            className="relative overflow-hidden rounded-2xl bg-brand-strong p-5 text-white shadow-card sm:p-6"
            aria-labelledby="meetup-heading"
          >
            <h2 id="meetup-heading" className="flex items-center gap-2 text-sm font-medium text-white/85">
              <MapPinIcon className="size-4" aria-hidden="true" /> Meetup
            </h2>
            <p className="mt-2 text-2xl font-bold break-words">{request.meetup_place}</p>
            <p className="mt-1 flex items-center gap-2 text-white/90">
              <CalendarDotsIcon className="size-4" aria-hidden="true" />
              {formatManilaDateTime(request.meetup_at)} (Manila time)
            </p>
            <p className="mt-4 flex items-start gap-2 border-t border-white/15 pt-4 text-sm text-white/85">
              <HandCoinsIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              Payment and handover happen in person, outside CampusBid. Inspect the item before you pay.
            </p>
          </section>

          <ChatPanel key={request.id} request={request} userId={userId} otherName={otherName} />

          <section className="surface rounded-2xl p-5 sm:p-6" aria-labelledby="request-details-heading">
            <h2 id="request-details-heading" className="text-lg font-semibold">
              Details
            </h2>
            <dl className="mt-2 divide-y text-sm">
              <Row label="Item">
                {listing ? (
                  <Link to={`/listings/${listing.id}`} className="font-medium text-brand underline-offset-4 hover:underline">
                    {listing.title}
                  </Link>
                ) : (
                  'No longer visible to you'
                )}
              </Row>
              <Row label="Price the buyer saw">
                <span className="font-semibold">{formatPeso(request.price_seen)}</span>
                {priceChanged && listing && (
                  <span className="block text-muted-foreground">
                    The listing price is now {formatPeso(listing.price)}. Confirm the price before you pay.
                  </span>
                )}
              </Row>
              <Row label="Buyer">{isBuyer ? 'You' : buyerName}</Row>
              <Row label="Seller">{isBuyer ? sellerName : 'You'}</Row>
              {request.note && (
                <Row label="Buyer's note">
                  <span className="whitespace-pre-line">{request.note}</span>
                </Row>
              )}
              {request.closed_reason && <Row label="Reason given">{request.closed_reason}</Row>}
            </dl>
            <RequestActions
              request={request}
              role={isBuyer ? 'buyer' : 'seller'}
              itemTitle={listing ? listing.title : 'this item'}
              onDone={handleDone}
            />
          </section>
        </div>

        <div className="min-w-0 space-y-6">
          {listing && (
            <div className="surface overflow-hidden rounded-2xl">
              <ListingPhoto url={photoUrl} title={listing.title} className="aspect-[4/3] w-full" />
              <div className="space-y-3 p-5">
                <StockNote photoPath={listing.photo_path} />
                <SellerChip name={otherName} note={isBuyer ? 'Seller' : 'Buyer'} />
              </div>
            </div>
          )}
          <section className="surface rounded-2xl p-5" aria-labelledby="timeline-heading">
            <h2 id="timeline-heading" className="text-lg font-semibold">
              What has happened
            </h2>
            <ol className="mt-4">
              {steps.map((step, index) => (
                <li key={step.label} className="relative flex gap-3 pb-5 last:pb-0">
                  {index < steps.length - 1 && <span className="absolute top-6 bottom-0 left-[11px] w-px bg-border" aria-hidden="true" />}
                  <StepIcon state={step.state} />
                  <div className="min-w-0">
                    <p className={step.state === 'next' ? 'font-medium text-muted-foreground' : 'font-medium'}>
                      {step.label}
                      <span className="sr-only">
                        {step.state === 'done' ? ' (done)' : step.state === 'stopped' ? ' (ended here)' : ' (not yet)'}
                      </span>
                    </p>
                    {step.when && <p className="text-sm text-muted-foreground">{step.when}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </article>
  )
}

// The four stages of a deal across the top. A declined or cancelled request
// stops at the stage it reached, marked in words as well as colour.
function ProgressStepper({ request }: { request: PurchaseRequest }) {
  const stopped = request.status === 'declined' || request.status === 'cancelled'
  const reached = request.status === 'completed' ? 4 : request.status === 'accepted' || (stopped && request.accepted_at) ? 2 : 1
  const stages = ['Request sent', 'Seller accepted', 'Meet and pay', 'Handed over']
  return (
    <ol className="surface mb-6 grid grid-cols-2 gap-3 rounded-2xl p-4 sm:grid-cols-4 sm:gap-0 sm:p-5" aria-label="Request progress">
      {stages.map((label, index) => {
        const n = index + 1
        const done = n <= reached
        const current = !stopped && n === reached + 1
        const stopHere = stopped && n === reached + 1
        return (
          <li key={label} className="relative flex items-center gap-2.5 sm:flex-col sm:items-start sm:gap-2 sm:pr-4">
            {index < stages.length - 1 && (
              <span
                className={cn('absolute top-4 left-10 hidden h-0.5 w-[calc(100%-3rem)] rounded sm:block', n < reached ? 'bg-brand' : 'bg-border')}
                aria-hidden="true"
              />
            )}
            <span
              className={cn(
                'relative z-10 grid size-8 shrink-0 place-items-center rounded-full border-2 text-sm font-bold',
                done && 'border-brand bg-brand text-white',
                current && 'border-brand bg-brand-soft text-brand-ink',
                stopHere && 'border-red-600 bg-red-50 text-red-700',
                !done && !current && !stopHere && 'border-border bg-card text-muted-foreground',
              )}
              aria-hidden="true"
            >
              {done ? <CheckIcon className="size-4" /> : stopHere ? <XIcon className="size-4" /> : n}
            </span>
            <span className="min-w-0">
              <span className={cn('block text-sm font-semibold', !done && !current && !stopHere && 'text-muted-foreground')}>
                {stopHere ? (request.status === 'declined' ? 'Declined' : 'Cancelled') : label}
              </span>
              <span className="block text-xs text-muted-foreground">
                {done ? 'Done' : current ? 'Up next' : stopHere ? 'Ended here' : 'Not yet'}
              </span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-2.5 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  )
}

function StepIcon({ state }: { state: Step['state'] }) {
  if (state === 'done') {
    return (
      <span className="relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground" aria-hidden="true">
        <CheckIcon className="size-3.5" />
      </span>
    )
  }
  if (state === 'stopped') {
    return (
      <span className="relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full bg-destructive text-white" aria-hidden="true">
        <XIcon className="size-3.5" />
      </span>
    )
  }
  return <span className="relative z-10 size-6 shrink-0 rounded-full border-2 border-dashed border-muted-foreground/50 bg-background" aria-hidden="true" />
}

type Step = { label: string; when: string; state: 'done' | 'stopped' | 'next' }

// The request's history in words, oldest first, with the next step when one is due.
function timeline(request: PurchaseRequest, isBuyer: boolean): Step[] {
  const steps: Step[] = [{ label: 'Request sent', when: formatManilaDateTime(request.created_at), state: 'done' }]
  if (request.accepted_at) {
    steps.push({ label: 'Accepted by the seller', when: formatManilaDateTime(request.accepted_at), state: 'done' })
  }
  switch (request.status) {
    case 'pending':
      steps.push({
        label: 'Seller accepts or declines',
        when: isBuyer ? 'Waiting for the seller.' : 'Waiting for you.',
        state: 'next',
      })
      break
    case 'accepted':
      steps.push({
        label: 'Meet, inspect and pay in person',
        when: `At ${request.meetup_place}, ${formatManilaDateTime(request.meetup_at)}. The seller then marks it as handed over.`,
        state: 'next',
      })
      break
    case 'completed':
      steps.push({
        label: 'Handed over; item sold',
        when: request.completed_at ? formatManilaDateTime(request.completed_at) : '',
        state: 'done',
      })
      break
    case 'declined':
      steps.push({
        label: 'Declined by the seller',
        when: request.closed_at ? formatManilaDateTime(request.closed_at) : '',
        state: 'stopped',
      })
      break
    case 'cancelled':
      steps.push({
        label: 'Cancelled',
        when: request.closed_at ? formatManilaDateTime(request.closed_at) : '',
        state: 'stopped',
      })
      break
  }
  return steps
}
