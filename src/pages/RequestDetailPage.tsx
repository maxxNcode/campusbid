import { useEffect, useState, type ReactNode } from 'react'
import { CalendarClockIcon, CheckCircle2Icon, CheckIcon, MapPinIcon, XIcon } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router'
import { useAuth } from '../lib/auth-context'
import { formatManilaDateTime } from '../lib/format'
import { formatPeso } from '../lib/listing-rules'
import { fetchListing, fetchMemberNames, signedPhotoUrls } from '../lib/listings'
import RequestActions from '../components/RequestActions'
import { fetchRequest } from '../lib/requests'
import { EmptyState, ErrorNotice, ListingStatusBadge, Loading, Outcome, PageHeader, RequestStatusBadge } from '../components/ui'
import ListingPhoto from '../components/ListingPhoto'
import { SellerChip } from '../components/ListingCard'
import StockNote from '../components/StockNote'
import { Alert, AlertDescription } from '../components/ui/alert'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '../components/ui/breadcrumb'
import { Button } from '../components/ui/button'
import { Card, CardContent } from '../components/ui/card'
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

  if (state.kind === 'loading') return <Loading>Loading the request…</Loading>
  if (state.kind === 'error') return <ErrorNotice>Could not load this request. Check your connection and reload.</ErrorNotice>
  if (state.kind === 'missing') {
    return (
      <EmptyState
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
        <Alert role="status" className="mb-4">
          <CheckCircle2Icon />
          <AlertDescription>Your request is sent. The seller can accept or decline it.</AlertDescription>
        </Alert>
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

      <PageHeader title={<>Request for {listing ? listing.title : 'an item'}</>}>
        <span className="inline-flex flex-wrap items-center gap-2 text-sm">
          <span>Request status:</span> <RequestStatusBadge status={request.status} />
          {listing && (
            <>
              <span className="sm:ml-2">Listing:</span> <ListingStatusBadge status={listing.status} />
            </>
          )}
        </span>
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          <Card className="gap-3 border-primary/30 bg-primary/5 py-5" aria-labelledby="meetup-heading">
            <CardContent className="px-5">
              <h2 id="meetup-heading" className="flex items-center gap-2 text-sm font-medium text-primary">
                <MapPinIcon className="size-4" aria-hidden="true" /> Meetup
              </h2>
              <p className="mt-2 text-xl font-semibold break-words">{request.meetup_place}</p>
              <p className="flex items-center gap-2">
                <CalendarClockIcon className="size-4 text-muted-foreground" aria-hidden="true" />
                {formatManilaDateTime(request.meetup_at)} (Manila time)
              </p>
              <p className="mt-3 text-sm text-muted-foreground">
                Payment and handover happen in person, outside CampusBid. Inspect the item before you pay.
              </p>
            </CardContent>
          </Card>

          <Card className="py-5" aria-labelledby="request-details-heading">
            <CardContent className="px-5">
              <h2 id="request-details-heading" className="text-lg font-semibold">
                Details
              </h2>
              <dl className="mt-2 divide-y text-sm">
                <Row label="Item">
                  {listing ? (
                    <Link to={`/listings/${listing.id}`} className="font-medium text-primary underline-offset-4 hover:underline">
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
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0 space-y-6">
          {listing && (
            <Card className="gap-0 overflow-hidden py-0">
              <ListingPhoto url={photoUrl} title={listing.title} className="aspect-[4/3] w-full" />
              <CardContent className="space-y-3 p-5">
                <StockNote photoPath={listing.photo_path} />
                <SellerChip
                  name={otherName}
                  note={isBuyer ? 'Seller' : 'Buyer'}
                />
              </CardContent>
            </Card>
          )}
          <Card className="py-5" aria-labelledby="timeline-heading">
            <CardContent className="px-5">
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
            </CardContent>
          </Card>
        </div>
      </div>
    </article>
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
