import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ArchiveIcon, CheckCircleIcon, ClockIcon, PackageIcon, PencilSimpleIcon, PlusIcon, TagIcon } from '@phosphor-icons/react'

import { useAuth } from '../lib/auth-context'
import { formatManilaDateTime } from '../lib/format'
import { CONDITION_LABELS, LISTING_STATUS_LABELS, formatPeso, timeLeft, type ListingStatus } from '../lib/listing-rules'
import { fetchMyListings, signedPhotoUrls, withdrawListing } from '../lib/listings'
import ListingPhoto from '../components/ListingPhoto'
import { EmptyState, ErrorNotice, ListingStatusBadge, Loading, PageHeader, StatTile, SuccessNotice, pillTabsList, pillTabsTrigger } from '../components/ui'
import { useConfirm } from '../components/use-confirm'

import { Button } from '../components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs'
import type { Listing } from '../types/database'

const STATUS_ORDER: ListingStatus[] = ['active', 'reserved', 'sold', 'withdrawn']

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; listings: Listing[]; photoUrls: Map<string, string> }

async function loadListings(userId: string): Promise<LoadState> {
  try {
    const listings = await fetchMyListings(userId)
    const photoUrls = await signedPhotoUrls(listings.flatMap((listing) => (listing.photo_path ? [listing.photo_path] : [])))
    return { kind: 'ready', listings, photoUrls }
  } catch {
    return { kind: 'error' }
  }
}

export default function MyListingsPage() {
  const { session } = useAuth()
  const userId = session?.user.id ?? ''
  const [state, setState] = useState<LoadState>({ kind: 'loading' })
  const [statusFilter, setStatusFilter] = useState<ListingStatus | 'all'>('all')
  const [message, setMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [busyId, setBusyId] = useState<number | null>(null)
  const [confirm, dialog] = useConfirm()

  useEffect(() => {
    let cancelled = false
    loadListings(userId).then((next) => {
      if (!cancelled) setState(next)
    })
    return () => {
      cancelled = true
    }
  }, [userId])

  async function handleWithdraw(listing: Listing) {
    const ok = await confirm({
      title: 'Withdraw this listing?',
      body: (
        <p>
          “{listing.title}” leaves Browse, any pending requests on it are cancelled, and it cannot be made available
          again. Its history is kept.
        </p>
      ),
      confirmLabel: 'Withdraw listing',
      cancelLabel: 'Keep it',
      danger: true,
    })
    if (!ok) return
    setMessage('')
    setErrorMessage('')
    setBusyId(listing.id)
    let withdrawn = true
    try {
      await withdrawListing(listing.id)
    } catch {
      withdrawn = false
    }
    // Refresh first, then show the message, so the row and the message agree.
    setState(await loadListings(userId))
    if (withdrawn) setMessage(`“${listing.title}” is withdrawn.`)
    else setErrorMessage(`“${listing.title}” could not be withdrawn. It may no longer be available; the list has been refreshed.`)
    setBusyId(null)
  }

  const sellButton = (
    <Button asChild className="h-10 rounded-full px-5">
      <Link to="/sell">
        <PlusIcon /> Sell an item
      </Link>
    </Button>
  )
  const header = (
    <PageHeader title="My Listings" actions={sellButton} icon={PackageIcon}>
      Everything you have put up for sale. Only available listings can be edited or withdrawn.
    </PageHeader>
  )

  if (state.kind === 'loading') {
    return (
      <section>
        {header}
        <Loading variant="list">Loading your listings…</Loading>
      </section>
    )
  }
  if (state.kind === 'error') {
    return (
      <section>
        {header}
        <ErrorNotice>Could not load your listings. Check your connection and reload.</ErrorNotice>
      </section>
    )
  }

  const listings = state.listings
  const shownFor = (status: ListingStatus | 'all') =>
    status === 'all' ? listings : listings.filter((listing) => listing.status === status)
  const tiles: { status: ListingStatus; icon: typeof PackageIcon; tone: 'green' | 'amber' | 'brand' | 'grey' }[] = [
    { status: 'active', icon: TagIcon, tone: 'green' },
    { status: 'reserved', icon: ClockIcon, tone: 'amber' },
    { status: 'sold', icon: CheckCircleIcon, tone: 'brand' },
    { status: 'withdrawn', icon: ArchiveIcon, tone: 'grey' },
  ]

  return (
    <section>
      {dialog}
      {header}

      {message && <SuccessNotice>{message}</SuccessNotice>}
      {errorMessage && <ErrorNotice>{errorMessage}</ErrorNotice>}

      {listings.length === 0 ? (
        <EmptyState icon={PackageIcon} title="You have not listed anything yet." action={sellButton}>
          Add a photo, a fixed price or a starting bid, and the item's condition. It shows in Browse straight away.
        </EmptyState>
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {tiles.map((tile) => (
              <StatTile
                key={tile.status}
                label={LISTING_STATUS_LABELS[tile.status]}
                value={shownFor(tile.status).length}
                icon={tile.icon}
                tone={tile.tone}
                active={statusFilter === tile.status}
                onClick={() => setStatusFilter(statusFilter === tile.status ? 'all' : tile.status)}
              />
            ))}
          </div>
          <Tabs value={statusFilter} onValueChange={(value) => setStatusFilter(value as ListingStatus | 'all')}>
            <div className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
              <TabsList aria-label="Filter by listing status" className={pillTabsList}>
                <TabsTrigger value="all" className={pillTabsTrigger}>
                  All <span className="count">{listings.length}</span>
                </TabsTrigger>
                {STATUS_ORDER.map((status) => (
                  <TabsTrigger key={status} value={status} className={pillTabsTrigger}>
                    {LISTING_STATUS_LABELS[status]} <span className="count">{shownFor(status).length}</span>
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
            {(['all', ...STATUS_ORDER] as const).map((status) => {
              const shown = shownFor(status)
              return (
                <TabsContent key={status} value={status} className="mt-4">
                  {shown.length === 0 ? (
                    <EmptyState title={`None of your listings are ${LISTING_STATUS_LABELS[status as ListingStatus]?.toLowerCase()}.`}>
                      Choose another status above to see the rest.
                    </EmptyState>
                  ) : (
                    <ul className="surface divide-y overflow-hidden rounded-2xl">
                      <li className="hidden grid-cols-[minmax(0,1fr)_120px_130px_210px] gap-4 bg-background px-5 py-2.5 text-xs font-semibold text-muted-foreground md:grid" aria-hidden="true">
                        <span>Item</span>
                        <span>Price</span>
                        <span>Status</span>
                        <span className="text-right">Actions</span>
                      </li>
                      {shown.map((listing) => (
                        <li
                          key={listing.id}
                          className="grid gap-3 p-4 transition-colors hover:bg-background md:grid-cols-[minmax(0,1fr)_120px_130px_210px] md:items-center md:gap-4 md:px-5"
                        >
                          <div className="flex min-w-0 items-center gap-4">
                            <ListingPhoto
                              url={listing.photo_path ? state.photoUrls.get(listing.photo_path) : undefined}
                              title={listing.title}
                              className="size-16 shrink-0 rounded-xl"
                            />
                            <div className="min-w-0">
                              <h2 className="font-semibold break-words">
                                <Link
                                  to={`/listings/${listing.id}`}
                                  className="rounded-sm outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                                >
                                  {listing.title}
                                </Link>
                              </h2>
                              <p className="text-sm text-muted-foreground">
                                {CONDITION_LABELS[listing.condition]} · Listed {formatManilaDateTime(listing.created_at)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 md:contents">
                            {listing.sale_mode === 'bid' ? (
                              <div className="text-sm">
                                <p className="font-bold tabular-nums">
                                  {listing.bid_count > 0 ? formatPeso(Number(listing.current_bid)) : formatPeso(Number(listing.starting_bid))}
                                </p>
                                <p className="text-muted-foreground">
                                  {listing.bid_count} {listing.bid_count === 1 ? 'bid' : 'bids'} ·{' '}
                                  {listing.bid_ends_at && timeLeft(listing.bid_ends_at)
                                    ? `ends in ${timeLeft(listing.bid_ends_at)}`
                                    : listing.status === 'active'
                                      ? listing.bid_count > 0
                                        ? 'ended, accept the winner'
                                        : 'ended, no bids'
                                      : 'closed'}
                                </p>
                              </div>
                            ) : (
                              <p className="font-bold tabular-nums">{formatPeso(listing.price)}</p>
                            )}
                            <div>
                              <ListingStatusBadge status={listing.status} />
                            </div>
                          </div>
                          <div className="flex gap-2 md:justify-end">
                            {listing.status === 'active' ? (
                              <>
                                <Button asChild variant="outline" size="sm" className="flex-1 rounded-full md:flex-none">
                                  <Link to={`/listings/${listing.id}/edit`}>
                                    <PencilSimpleIcon /> Edit<span className="sr-only"> {listing.title}</span>
                                  </Link>
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="flex-1 rounded-full text-destructive hover:bg-red-50 hover:text-destructive md:flex-none"
                                  disabled={busyId === listing.id}
                                  onClick={() => handleWithdraw(listing)}
                                >
                                  <ArchiveIcon />
                                  {busyId === listing.id ? 'Withdrawing…' : 'Withdraw'}
                                  <span className="sr-only"> {listing.title}</span>
                                </Button>
                              </>
                            ) : (
                              <Button asChild variant="ghost" size="sm" className="rounded-full">
                                <Link to={`/listings/${listing.id}`}>
                                  View<span className="sr-only"> {listing.title}</span>
                                </Link>
                              </Button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </TabsContent>
              )
            })}
          </Tabs>
        </>
      )}
    </section>
  )
}
