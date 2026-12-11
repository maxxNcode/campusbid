import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import RequestActions from '../components/RequestActions'
import { useAuth } from '../lib/auth-context'
import { formatManilaDateTime } from '../lib/format'
import { formatPeso } from '../lib/listing-rules'
import { fetchMemberNames, signedPhotoUrls } from '../lib/listings'
import ListingPhoto from '../components/ListingPhoto'
import { cn } from '@/lib/utils'
import { CalendarDotsIcon, CaretRightIcon, ChatCircleDotsIcon, CheckCircleIcon, ClockIcon, HandshakeIcon, MapPinIcon, PaperPlaneTiltIcon, TrayIcon } from '@phosphor-icons/react'

import { fetchMyRequests, fetchRequestsReceived } from '../lib/requests'
import { fetchUnreadCounts, watchUnread } from '../lib/chat'
import { REQUEST_STATUS_LABELS, type RequestStatus } from '../lib/request-rules'
import { EmptyState, ErrorNotice, Loading, Outcome, PageHeader, RequestStatusBadge, StatTile, pillTabsList, pillTabsTrigger } from '../components/ui'
import { Button } from '../components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs'
import type { Listing, PurchaseRequest } from '../types/database'
import MyBids from '../components/MyBids'

type Props = { role: 'buyer' | 'seller' }
type LoadState =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; requests: PurchaseRequest[]; listings: Map<number, Listing>; names: Map<string, string>; photoUrls: Map<string, string> }

const FILTERS: (RequestStatus | 'all')[] = ['all', 'pending', 'accepted', 'declined', 'cancelled', 'completed']

async function loadRequests(role: Props['role'], userId: string): Promise<LoadState> {
  try {
    const { requests, listings } = await (role === 'seller' ? fetchRequestsReceived(userId) : fetchMyRequests(userId))
    const people = role === 'seller'
      ? requests.map((request) => request.buyer_id)
      : [...listings.values()].map((listing) => listing.seller_id)
    const paths = [...listings.values()].flatMap((listing) => (listing.photo_path ? [listing.photo_path] : []))
    const [names, photoUrls] = await Promise.all([
      fetchMemberNames(people),
      signedPhotoUrls(paths).catch(() => new Map<string, string>()),
    ])
    return { kind: 'ready', requests, listings, names, photoUrls }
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
  const [unread, setUnread] = useState<Map<number, number>>(new Map())

  // Unread chat messages per request, kept current while the page is open.
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    const count = () => {
      fetchUnreadCounts()
        .then(({ byRequest }) => {
          if (!cancelled) setUnread(byRequest)
        })
        .catch(() => undefined)
    }
    count()
    const stop = watchUnread(count)
    return () => {
      cancelled = true
      stop()
    }
  }, [userId])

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
      : 'Your bids, and the requests you sent to sellers. Items you win by bidding show up here as accepted requests.'

  if (state.kind === 'loading') {
    return (
      <section>
        <PageHeader title={title} icon={role === 'seller' ? TrayIcon : PaperPlaneTiltIcon}>{intro}</PageHeader>
        <Loading variant="list">Loading requests…</Loading>
      </section>
    )
  }
  if (state.kind === 'error') {
    return (
      <section>
        <PageHeader title={title} icon={role === 'seller' ? TrayIcon : PaperPlaneTiltIcon}>{intro}</PageHeader>
        <ErrorNotice>Could not load your requests. Check your connection and reload.</ErrorNotice>
      </section>
    )
  }

  const { requests, listings, names, photoUrls } = state
  const shownFor = (status: RequestStatus | 'all') =>
    status === 'all' ? requests : requests.filter((request) => request.status === status)

  const list = (shown: PurchaseRequest[]) => (
    <ul className="surface divide-y overflow-hidden rounded-2xl">
      {shown.map((request) => {
        const listing = listings.get(request.listing_id)
        const itemTitle = listing?.title ?? 'An item'
        const other = role === 'seller' ? names.get(request.buyer_id) : listing ? names.get(listing.seller_id) : undefined
        const needsAnswer = role === 'seller' && request.status === 'pending'
        const unreadHere = unread.get(request.id) ?? 0
        return (
          <li key={request.id} className={cn('relative p-4 transition-colors hover:bg-background sm:p-5', needsAnswer && 'bg-spark-soft/40')}>
            <div className="flex gap-4">
              <ListingPhoto
                url={listing?.photo_path ? photoUrls.get(listing.photo_path) : undefined}
                title={itemTitle}
                className="size-16 shrink-0 rounded-xl sm:size-20"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                  <h2 className="min-w-0 font-semibold break-words">
                    <Link
                      to={`/requests/${request.id}`}
                      className="rounded-sm outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      {itemTitle}
                    </Link>
                  </h2>
                  <span className="flex items-center gap-1.5">
                    {unreadHere > 0 && (
                      <Link
                        to={`/requests/${request.id}#chat`}
                        className="badge gap-1 border-0 bg-primary font-semibold text-primary-content"
                      >
                        <ChatCircleDotsIcon className="size-3.5" weight="fill" aria-hidden="true" />
                        {unreadHere} new
                        <span className="sr-only"> {unreadHere === 1 ? 'message' : 'messages'} about {itemTitle}</span>
                      </Link>
                    )}
                    <RequestStatusBadge status={request.status} />
                  </span>
                </div>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {role === 'seller' ? 'From ' : 'Seller: '}
                  <span className="font-medium text-foreground">{other ?? 'A CampusBid member'}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-semibold text-foreground tabular-nums">{formatPeso(request.price_seen)}</span>
                </p>
                <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                  <span className="inline-flex min-w-0 items-center gap-1.5">
                    <MapPinIcon className="size-4 shrink-0 text-brand" aria-hidden="true" />
                    <span className="break-words">{request.meetup_place}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDotsIcon className="size-4 shrink-0 text-brand" aria-hidden="true" />
                    {formatManilaDateTime(request.meetup_at)}
                  </span>
                </p>
                {request.closed_reason && (
                  <p className="mt-2 rounded-lg bg-muted px-3 py-2 text-sm break-words">
                    <span className="text-muted-foreground">Reason: </span>
                    {request.closed_reason}
                  </p>
                )}
                <div className="mt-1 flex flex-wrap gap-x-5">
                  <Button asChild variant="link" className="h-auto p-0">
                    <Link to={`/requests/${request.id}`}>
                      Open request and timeline<span className="sr-only"> for {itemTitle}</span>
                      <CaretRightIcon />
                    </Link>
                  </Button>
                  {request.accepted_at && (
                    <Button asChild variant="link" className="h-auto p-0">
                      <Link to={`/requests/${request.id}#chat`}>
                        <ChatCircleDotsIcon /> Chat<span className="sr-only"> about {itemTitle}</span>
                      </Link>
                    </Button>
                  )}
                </div>
                <RequestActions request={request} role={role} itemTitle={itemTitle} onDone={handleDone} />
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )

  const waiting = shownFor('pending').length
  const accepted = shownFor('accepted').length
  const completed = shownFor('completed').length

  return (
    <section className="w-full">
      <PageHeader title={title} icon={role === 'seller' ? TrayIcon : PaperPlaneTiltIcon}>
        {intro}
      </PageHeader>
      {outcome && <Outcome outcome={outcome} />}

      {requests.length > 0 && (
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatTile
            label={role === 'seller' ? 'Waiting for your answer' : 'Waiting for the seller'}
            value={waiting}
            icon={ClockIcon}
            tone="amber"
            active={filter === 'pending'}
            onClick={() => setFilter('pending')}
          />
          <StatTile label="Accepted, meetup set" value={accepted} icon={HandshakeIcon} active={filter === 'accepted'} onClick={() => setFilter('accepted')} />
          <StatTile label="Completed" value={completed} icon={CheckCircleIcon} tone="green" active={filter === 'completed'} onClick={() => setFilter('completed')} />
        </div>
      )}

      {role === 'buyer' && <MyBids userId={userId} />}

      {requests.length === 0 ? (
        role === 'seller' ? (
          <EmptyState
            icon={TrayIcon}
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
            icon={PaperPlaneTiltIcon}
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
          <div className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
            <TabsList aria-label="Filter by request status" className={pillTabsList}>
              {FILTERS.map((status) => (
                <TabsTrigger key={status} value={status} className={pillTabsTrigger}>
                  {status === 'all' ? 'All' : REQUEST_STATUS_LABELS[status]}
                  <span className="count">{shownFor(status).length}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          {FILTERS.map((status) => {
            const shown = shownFor(status)
            return (
              <TabsContent key={status} value={status} className="mt-4">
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
