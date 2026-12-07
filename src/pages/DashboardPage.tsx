import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import {
  ArrowRightIcon,
  CalendarDotsIcon,
  CheckCircleIcon,
  GavelIcon,
  TrendUpIcon,
  MapPinIcon,
  PackageIcon,
  PlusIcon,
  StorefrontIcon,
  TrayIcon,
  type Icon,
} from '@phosphor-icons/react'

import { useAuth } from '../lib/auth-context'
import { fetchMyListings, signedPhotoUrls } from '../lib/listings'
import { fetchMyRequests, fetchRequestsReceived } from '../lib/requests'
import { biddingEnded, formatPeso, timeLeft } from '../lib/listing-rules'
import { fetchMyBids, type MyBid } from '../lib/bids'
import { formatManilaDateTime } from '../lib/format'
import type { Listing, PurchaseRequest } from '../types/database'
import ListingPhoto from '../components/ListingPhoto'
import { ErrorNotice, ListingStatusBadge, Loading, RequestStatusBadge } from '../components/ui'
import { cn } from '@/lib/utils'

type Data = {
  listings: Listing[]
  received: PurchaseRequest[]
  sent: PurchaseRequest[]
  listingById: Map<number, Listing>
  photos: Map<string, string>
  bids: MyBid[]
  loadedAt: number
}

function greeting(now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat('en-PH', { hour: 'numeric', hour12: false, timeZone: 'Asia/Manila' }).format(now))
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

// The signed-in member's own numbers, all read live from their listings and requests.
export default function DashboardPage() {
  const { profile, session } = useAuth()
  const userId = session?.user.id
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    Promise.all([fetchMyListings(userId), fetchRequestsReceived(userId), fetchMyRequests(userId), fetchMyBids(userId)])
      .then(async ([listings, received, sent, bids]) => {
        const listingById = new Map<number, Listing>([...received.listings, ...sent.listings])
        for (const listing of listings) listingById.set(listing.id, listing)
        for (const bid of bids) listingById.set(bid.listing.id, bid.listing)
        const paths = [...listingById.values()].map((listing) => listing.photo_path).filter((path): path is string => !!path)
        const photos = paths.length ? await signedPhotoUrls(paths).catch(() => new Map<string, string>()) : new Map<string, string>()
        if (!cancelled) setData({ listings, received: received.requests, sent: sent.requests, listingById, photos, bids, loadedAt: Date.now() })
      })
      .catch(() => {
        if (!cancelled) setError('Your overview could not load. Check your connection and refresh the page.')
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  const firstName = (profile?.full_name ?? '').split(' ')[0]

  if (error) return <ErrorNotice>{error}</ErrorNotice>
  if (!data) return <Loading>Loading your overview…</Loading>

  const now = data.loadedAt
  const active = data.listings.filter((listing) => listing.status === 'active')
  const reserved = data.listings.filter((listing) => listing.status === 'reserved')
  const sold = data.listings.filter((listing) => listing.status === 'sold')
  const toAnswer = data.received.filter((request) => request.status === 'pending')
  const waitingOnSellers = data.sent.filter((request) => request.status === 'pending')
  const meetups = [
    ...data.received.map((request) => ({ request, role: 'seller' as const })),
    ...data.sent.map((request) => ({ request, role: 'buyer' as const })),
  ]
    .filter(({ request }) => request.status === 'accepted' && new Date(request.meetup_at).getTime() > now - 2 * 3600_000)
    .sort((a, b) => a.request.meetup_at.localeCompare(b.request.meetup_at))
  const auctions = active.filter((listing) => listing.sale_mode === 'bid')
  const openAuctions = auctions.filter((listing) => !biddingEnded(listing, now))
  const endedAuctions = auctions.length - openAuctions.length
  const bidsOnMine = openAuctions.reduce((sum, listing) => sum + listing.bid_count, 0)
  const liveDesc = [openAuctions.length ? `${bidsOnMine} ${bidsOnMine === 1 ? 'bid' : 'bids'} so far` : 'None running', endedAuctions ? `${endedAuctions} ended` : ''].filter(Boolean).join(', ')
  const liveBids = data.bids.filter(({ listing }) => listing.status === 'active')
  const leading = liveBids.filter((bid) => bid.leading)
  const outbid = liveBids.filter((bid) => !bid.leading)
  const soldTotal = sold.reduce((sum, listing) => sum + Number(listing.price), 0)
  const photoFor = (listing?: Listing) => (listing?.photo_path ? data.photos.get(listing.photo_path) : undefined)

  return (
    <div className="grid grid-cols-1 gap-6 [&>*]:min-w-0">
      <header className="flex flex-wrap items-end gap-4">
        <div className="mr-auto min-w-0">
          <p className="text-sm text-base-content/60">{greeting()}{firstName ? `, ${firstName}` : ''}</p>
          <h1 className="text-2xl font-bold tracking-[-0.02em] sm:text-[1.75rem]">Your CampusBid overview</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/" className="btn rounded-full border-base-300 bg-base-100 shadow-none">
            <StorefrontIcon className="size-4.5" /> Browse items
          </Link>
          <Link to="/sell" className="btn rounded-full btn-primary">
            <PlusIcon className="size-4.5" weight="bold" /> Sell an item
          </Link>
        </div>
      </header>

      <section aria-label="Your numbers" className="stats grid w-full grid-flow-row grid-cols-[repeat(2,minmax(0,1fr))] [&>.stat]:min-w-0 [&>.stat]:px-4 sm:[&>.stat]:px-6 overflow-hidden rounded-box border border-base-300 bg-base-100 shadow-card lg:grid-cols-[repeat(3,minmax(0,1fr))] [&>.stat]:border-b [&>.stat]:border-base-300">
        <Stat icon={PackageIcon} title="Active listings" value={active.length} desc={reserved.length ? `${reserved.length} reserved for a buyer` : 'Open for requests'} to="/my-listings" />
        <Stat icon={GavelIcon} title="Live auctions" value={openAuctions.length} desc={liveDesc} to="/my-listings" />
        <Stat
          icon={TrendUpIcon}
          title="Bids you lead"
          value={leading.length}
          desc={outbid.length ? `Outbid on ${outbid.length}` : liveBids.length ? 'Not outbid anywhere' : 'No open bids'}
          to="/my-requests"
          highlight={outbid.length > 0}
        />
        <Stat
          icon={TrayIcon}
          title="Requests to answer"
          value={toAnswer.length}
          desc={toAnswer.length ? 'Buyers are waiting on you' : 'All caught up'}
          to="/requests-received"
          highlight={toAnswer.length > 0}
        />
        <Stat icon={CalendarDotsIcon} title="Upcoming meetups" value={meetups.length} desc={meetups[0] ? formatManilaDateTime(meetups[0].request.meetup_at) : 'None booked'} />
        <Stat icon={CheckCircleIcon} title="Items sold" value={sold.length} desc={sold.length ? `${formatPeso(soldTotal)} in total` : 'No sales yet'} />
      </section>

      {(auctions.length > 0 || liveBids.length > 0) && (
        <div className="grid grid-cols-1 items-start gap-6 [&>*]:min-w-0 lg:grid-cols-2">
          <Panel title="Your auctions">
            {auctions.length === 0 ? (
              <Empty>
                None of your items is up for bids.{' '}
                <Link to="/sell" className="link link-primary">
                  Start an auction
                </Link>
              </Empty>
            ) : (
              <ul className="divide-y divide-base-300">
                {auctions.map((listing) => {
                  const ended = biddingEnded(listing, now)
                  const left = listing.bid_ends_at ? timeLeft(listing.bid_ends_at, now) : null
                  return (
                    <li key={listing.id} className="flex items-center gap-3 py-3">
                      <ListingPhoto url={photoFor(listing)} title={listing.title} className="size-12 shrink-0 rounded-lg" />
                      <Link to={`/listings/${listing.id}`} className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{listing.title}</p>
                        <p className="text-sm text-base-content/60">
                          {ended
                            ? listing.bid_count
                              ? `Ended, accept the winner: ${formatPeso(listing.current_bid ?? 0)}`
                              : 'Ended with no bids'
                            : listing.bid_count ? `High bid ${formatPeso(listing.current_bid ?? 0)}, ${listing.bid_count} ${listing.bid_count === 1 ? 'bid' : 'bids'}` : `Starts at ${formatPeso(listing.starting_bid ?? listing.price)}, no bids yet`}
                        </p>
                      </Link>
                      <span className={cn('badge badge-sm shrink-0 font-semibold whitespace-nowrap', ended ? 'badge-warning' : 'badge-soft badge-primary')}>
                        {ended ? 'Ended' : left ?? 'Open'}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </Panel>
          <Panel title="Items you bid on">
            {liveBids.length === 0 ? (
              <Empty>
                You have no open bids.{' '}
                <Link to="/" className="link link-primary">
                  Find an auction
                </Link>
              </Empty>
            ) : (
              <ul className="divide-y divide-base-300">
                {liveBids.slice(0, 6).map(({ listing, myTopBid, leading: ahead }) => (
                  <li key={listing.id} className="flex items-center gap-3 py-3">
                    <ListingPhoto url={photoFor(listing)} title={listing.title} className="size-12 shrink-0 rounded-lg" />
                    <Link to={`/listings/${listing.id}`} className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{listing.title}</p>
                      <p className="text-sm text-base-content/60 tabular-nums">
                        Your bid {formatPeso(myTopBid)}, high {formatPeso(listing.current_bid ?? myTopBid)}
                      </p>
                    </Link>
                    <span className={cn('badge badge-sm shrink-0 font-semibold', ahead ? 'badge-soft badge-success' : 'badge-soft badge-error')}>
                      {ahead ? 'Leading' : 'Outbid'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 [&>*]:min-w-0 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel
          title="Needs your answer"
          action={
            <Link to="/requests-received" className="link text-sm font-medium link-primary">
              All received
            </Link>
          }
        >
          {toAnswer.length === 0 ? (
            <Empty>No buyer is waiting on you right now.</Empty>
          ) : (
            <ul className="divide-y divide-base-300">
              {toAnswer.slice(0, 5).map((request) => {
                const listing = data.listingById.get(request.listing_id)
                return (
                  <li key={request.id} className="flex items-center gap-3 py-3">
                    <ListingPhoto url={photoFor(listing)} title={listing?.title ?? 'Listing'} className="size-12 shrink-0 rounded-lg" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{listing?.title ?? 'Listing'}</p>
                      <p className="truncate text-sm text-base-content/60">
                        {formatPeso(request.price_seen)} · meet {formatManilaDateTime(request.meetup_at)}
                      </p>
                    </div>
                    <Link to={`/requests/${request.id}`} className="btn shrink-0 btn-sm rounded-full btn-primary">
                      Answer
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>

        <Panel title="Upcoming meetups">
          {meetups.length === 0 ? (
            <Empty>When a request is accepted, the meetup shows here.</Empty>
          ) : (
            <ul className="timeline timeline-vertical timeline-compact timeline-snap-icon -ml-2">
              {meetups.slice(0, 5).map(({ request, role }, index) => {
                const listing = data.listingById.get(request.listing_id)
                return (
                  <li key={request.id}>
                    {index > 0 && <hr className="bg-base-300" />}
                    <div className="timeline-middle">
                      <span className="grid size-6 place-items-center rounded-full bg-brand-soft text-brand">
                        <CalendarDotsIcon className="size-3.5" weight="fill" />
                      </span>
                    </div>
                    <Link to={`/requests/${request.id}`} className="timeline-end mb-4 ml-1 block rounded-xl p-2 hover:bg-base-200">
                      <time className="text-sm font-semibold">{formatManilaDateTime(request.meetup_at)}</time>
                      <p className="truncate text-sm">{listing?.title ?? 'Listing'}</p>
                      <p className="flex items-center gap-1 text-xs text-base-content/60">
                        <MapPinIcon className="size-3.5" /> {request.meetup_place} · you are the {role}
                      </p>
                    </Link>
                    {index < Math.min(meetups.length, 5) - 1 && <hr className="bg-base-300" />}
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 [&>*]:min-w-0 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel
          title="Your listings"
          action={
            <Link to="/my-listings" className="link text-sm font-medium link-primary">
              Manage
            </Link>
          }
        >
          {data.listings.length === 0 ? (
            <Empty>
              You have not listed anything yet.{' '}
              <Link to="/sell" className="link link-primary">
                Sell your first item
              </Link>
            </Empty>
          ) : (
            <div className="-mx-2 overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th className="hidden sm:table-cell">Status</th>
                    <th className="text-right">Price</th>
                  </tr>
                </thead>
                <tbody>
                  {data.listings.slice(0, 6).map((listing) => (
                    <tr key={listing.id} className="hover:bg-base-200/60">
                      <td>
                        <Link to={`/listings/${listing.id}`} className="flex items-center gap-3">
                          <ListingPhoto url={photoFor(listing)} title={listing.title} className="size-10 shrink-0 rounded-lg" />
                          <span className="min-w-0">
                            <span className="block max-w-56 truncate font-medium">{listing.title}</span>
                            <ListingStatusBadge status={listing.status} className="mt-1 sm:hidden" />
                          </span>
                        </Link>
                      </td>
                      <td className="hidden sm:table-cell">
                        <ListingStatusBadge status={listing.status} />
                      </td>
                      <td className="text-right font-semibold tabular-nums">{formatPeso(listing.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel
          title="Your requests to sellers"
          action={
            <Link to="/my-requests" className="link text-sm font-medium link-primary">
              All sent
            </Link>
          }
        >
          {data.sent.length === 0 ? (
            <Empty>
              You have not asked for any item yet.{' '}
              <Link to="/" className="link link-primary">
                Browse items
              </Link>
            </Empty>
          ) : (
            <ul className="divide-y divide-base-300">
              {data.sent.slice(0, 5).map((request) => {
                const listing = data.listingById.get(request.listing_id)
                return (
                  <li key={request.id} className="flex items-center gap-3 py-3">
                    <ListingPhoto url={photoFor(listing)} title={listing?.title ?? 'Listing'} className="size-10 shrink-0 rounded-lg" />
                    <Link to={`/requests/${request.id}`} className="min-w-0 flex-1">
                      <p className="truncate font-medium">{listing?.title ?? 'Listing'}</p>
                      <p className="text-sm text-base-content/60 tabular-nums">{formatPeso(request.price_seen)}</p>
                    </Link>
                    <RequestStatusBadge status={request.status} className="shrink-0" />
                  </li>
                )
              })}
            </ul>
          )}
          {waitingOnSellers.length > 0 && (
            <p className="mt-3 text-sm text-base-content/60">
              {waitingOnSellers.length} waiting for the seller's answer.
            </p>
          )}
        </Panel>
      </div>
    </div>
  )
}

function Stat({
  icon: StatIcon,
  title,
  value,
  desc,
  to,
  highlight = false,
}: {
  icon: Icon
  title: string
  value: number
  desc: string
  to?: string
  highlight?: boolean
}) {
  const body = (
    <>
      <div className="stat-figure hidden sm:block">
        <span className={cn('grid size-11 place-items-center rounded-2xl', highlight ? 'bg-spark-soft text-spark-ink' : 'bg-brand-soft text-brand')}>
          <StatIcon className="size-6" weight="duotone" aria-hidden="true" />
        </span>
      </div>
      <div className="stat-title text-sm text-base-content/65">{title}</div>
      <div className="stat-value font-display text-2xl tabular-nums sm:text-3xl">{value}</div>
      <div className="stat-desc truncate">{desc}</div>
    </>
  )
  if (!to) return <div className="stat">{body}</div>
  return (
    <Link to={to} className="stat transition-colors hover:bg-base-200/60">
      {body}
    </Link>
  )
}

function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="card border border-base-300 bg-base-100 shadow-card">
      <div className="card-body gap-3 p-5">
        <div className="flex items-center gap-3">
          <h2 className="card-title mr-auto text-base">{title}</h2>
          {action}
        </div>
        {children}
      </div>
    </section>
  )
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-center gap-2 rounded-xl bg-base-200 px-4 py-6 text-sm text-base-content/65">
      <ArrowRightIcon className="size-4 shrink-0 text-primary" aria-hidden="true" />
      <span>{children}</span>
    </p>
  )
}
