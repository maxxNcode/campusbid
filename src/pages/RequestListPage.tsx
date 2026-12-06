import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import RequestActions from '../components/RequestActions'
import { useAuth } from '../lib/auth-context'
import { formatManilaDateTime } from '../lib/format'
import { formatPeso } from '../lib/listing-rules'
import { fetchMemberNames } from '../lib/listings'
import { fetchMyRequests, fetchRequestsReceived } from '../lib/requests'
import { REQUEST_STATUS_LABELS, type RequestStatus } from '../lib/request-rules'
import { EmptyState, ErrorNotice, Loading, Outcome, PageHeader, RequestStatusBadge } from '../components/ui'
import { SellerChip } from '../components/ListingCard'
import { Button } from '../components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs'
import type { Listing, PurchaseRequest } from '../types/database'

type Props = { role: 'buyer' | 'seller' }
type LoadState =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; requests: PurchaseRequest[]; listings: Map<number, Listing>; names: Map<string, string> }

const FILTERS: (RequestStatus | 'all')[] = ['all', 'pending', 'accepted', 'declined', 'cancelled', 'completed']

async function loadRequests(role: Props['role'], userId: string): Promise<LoadState> {
  try {
    const { requests, listings } = await (role === 'seller' ? fetchRequestsReceived(userId) : fetchMyRequests(userId))
    const people = role === 'seller'
      ? requests.map((request) => request.buyer_id)
      : [...listings.values()].map((listing) => listing.seller_id)
    const names = await fetchMemberNames(people)
    return { kind: 'ready', requests, listings, names }
  } catch {
    return { kind: 'error' }
  }
}

// My Requests (role buyer) and Requests Received (role seller) share one layout.
export default function RequestListPage({ role }: Props) {
  const { session } = useAuth()
  const userId = session?.user.id ?? ''
  const [state, setState] = useState<LoadState>({ kind: 'loading' })
  const [filter, setFilter] = useState<RequestStatus | 'all'>('all')
  const [outcome, setOutcome] = useState<{ ok: boolean; message: string } | null>(null)

  useEffect(() => {
    let cancelled = false
    loadRequests(role, userId).then((next) => {
      if (!cancelled) setState(next)
    })
    return () => {
      cancelled = true
    }
  }, [role, userId])

  // After an action, fetch the list again and only then show the message.
  async function handleDone(result: { ok: boolean; message: string }) {
    const next = await loadRequests(role, userId)
    setState(next)
    setOutcome(result)
  }

  const title = role === 'seller' ? 'Requests Received' : 'My Requests'
  const intro =
    role === 'seller'
      ? 'Requests from buyers on your listings. Accepting one reserves the item for that buyer.'
      : 'Requests you sent to sellers. You can have one open request per item.'

  if (state.kind === 'loading') {
    return (
      <section>
        <PageHeader title={title}>{intro}</PageHeader>
        <Loading>Loading requests…</Loading>
      </section>
    )
  }
  if (state.kind === 'error') {
    return (
      <section>
        <PageHeader title={title}>{intro}</PageHeader>
        <ErrorNotice>Could not load your requests. Check your connection and reload.</ErrorNotice>
      </section>
    )
  }

  const { requests, listings, names } = state
  const shownFor = (status: RequestStatus | 'all') =>
    status === 'all' ? requests : requests.filter((request) => request.status === status)

  const list = (shown: PurchaseRequest[]) => (
    <ul className="grid gap-4">
      {shown.map((request) => {
        const listing = listings.get(request.listing_id)
        const itemTitle = listing?.title ?? 'An item'
        const other = role === 'seller' ? names.get(request.buyer_id) : listing ? names.get(listing.seller_id) : undefined
        return (
          <li key={request.id} className="rounded-xl border bg-card p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
              <SellerChip name={other ?? 'A CampusBid member'} note={role === 'seller' ? 'Buyer' : 'Seller'} className="mr-auto" />
              <RequestStatusBadge status={request.status} />
            </div>
            <h2 className="mt-3 text-lg font-semibold break-words">
              <Link
                to={`/requests/${request.id}`}
                className="rounded-sm outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {itemTitle}
              </Link>
            </h2>
            <dl className="mt-2 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_minmax(0,1fr)]">
              <div className="contents">
                <dt className="text-muted-foreground">Price seen</dt>
                <dd className="font-semibold">{formatPeso(request.price_seen)}</dd>
              </div>
              <div className="contents">
                <dt className="text-muted-foreground">Meetup</dt>
                <dd className="break-words">
                  {request.meetup_place}, {formatManilaDateTime(request.meetup_at)}
                </dd>
              </div>
              {request.closed_reason && (
                <div className="contents">
                  <dt className="text-muted-foreground">Reason</dt>
                  <dd className="break-words">{request.closed_reason}</dd>
                </div>
              )}
            </dl>
            <div className="mt-3">
              <Button asChild variant="link" className="h-auto p-0">
                <Link to={`/requests/${request.id}`}>
                  View request and timeline<span className="sr-only"> for {itemTitle}</span>
                </Link>
              </Button>
            </div>
            <RequestActions request={request} role={role} itemTitle={itemTitle} onDone={handleDone} />
          </li>
        )
      })}
    </ul>
  )

  return (
    <section className="mx-auto max-w-4xl">
      <PageHeader title={title}>{intro}</PageHeader>
      {outcome && <Outcome outcome={outcome} />}

      {requests.length === 0 ? (
        role === 'seller' ? (
          <EmptyState
            title="No requests yet."
            action={
              <Button asChild variant="outline">
                <Link to="/my-listings">Go to My Listings</Link>
              </Button>
            }
          >
            When a buyer requests one of your available items, it shows up here for you to accept or decline.
          </EmptyState>
        ) : (
          <EmptyState
            title="You have not sent any requests yet."
            action={
              <Button asChild>
                <Link to="/">Browse items</Link>
              </Button>
            }
          >
            Open an available item in Browse and choose a meetup place and time to send a request.
          </EmptyState>
        )
      ) : (
        <Tabs value={filter} onValueChange={(value) => setFilter(value as RequestStatus | 'all')}>
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <TabsList aria-label="Filter by request status">
              {FILTERS.map((status) => (
                <TabsTrigger key={status} value={status}>
                  {status === 'all' ? 'All' : REQUEST_STATUS_LABELS[status]}{' '}
                  <span className="text-muted-foreground">({shownFor(status).length})</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          {FILTERS.map((status) => {
            const shown = shownFor(status)
            return (
              <TabsContent key={status} value={status} className="mt-3">
                {shown.length === 0 ? (
                  <EmptyState title={`No ${status === 'all' ? '' : REQUEST_STATUS_LABELS[status].toLowerCase() + ' '}requests.`}>
                    Choose another status above to see the rest.
                  </EmptyState>
                ) : (
                  list(shown)
                )}
              </TabsContent>
            )
          })}
        </Tabs>
      )}
    </section>
  )
}
