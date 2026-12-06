import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { CheckCircle2Icon, PencilIcon, PlusIcon } from 'lucide-react'
import { useAuth } from '../lib/auth-context'
import { formatManilaDateTime } from '../lib/format'
import { CONDITION_LABELS, LISTING_STATUS_LABELS, formatPeso, type ListingStatus } from '../lib/listing-rules'
import { fetchMyListings, signedPhotoUrls, withdrawListing } from '../lib/listings'
import ListingPhoto from '../components/ListingPhoto'
import { EmptyState, ErrorNotice, ListingStatusBadge, Loading, PageHeader } from '../components/ui'
import { useConfirm } from '../components/use-confirm'
import { Alert, AlertDescription } from '../components/ui/alert'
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
    <Button asChild>
      <Link to="/sell">
        <PlusIcon /> Sell an item
      </Link>
    </Button>
  )
  const header = (
    <PageHeader title="My Listings" actions={sellButton}>
      Everything you have put up for sale. Only available listings can be edited or withdrawn.
    </PageHeader>
  )

  if (state.kind === 'loading') {
    return (
      <section>
        {header}
        <Loading>Loading your listings…</Loading>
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

  return (
    <section>
      {dialog}
      {header}

      {message && (
        <Alert role="status" className="mb-4">
          <CheckCircle2Icon />
          <AlertDescription>{message}</AlertDescription>
        </Alert>
      )}
      {errorMessage && (
        <div className="mb-4">
          <ErrorNotice>{errorMessage}</ErrorNotice>
        </div>
      )}

      {listings.length === 0 ? (
        <EmptyState title="You have not listed anything yet." action={sellButton}>
          Add a photo, a fixed price and the item's condition. It shows in Browse straight away.
        </EmptyState>
      ) : (
        <Tabs value={statusFilter} onValueChange={(value) => setStatusFilter(value as ListingStatus | 'all')}>
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <TabsList aria-label="Filter by listing status">
              <TabsTrigger value="all">
                All <span className="text-muted-foreground">({listings.length})</span>
              </TabsTrigger>
              {STATUS_ORDER.map((status) => (
                <TabsTrigger key={status} value={status}>
                  {LISTING_STATUS_LABELS[status]} <span className="text-muted-foreground">({shownFor(status).length})</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          {(['all', ...STATUS_ORDER] as const).map((status) => {
            const shown = shownFor(status)
            return (
              <TabsContent key={status} value={status} className="mt-3">
                {shown.length === 0 ? (
                  <EmptyState title={`None of your listings are ${LISTING_STATUS_LABELS[status as ListingStatus]?.toLowerCase()}.`}>
                    Choose another status above to see the rest.
                  </EmptyState>
                ) : (
                  <ul className="divide-y rounded-xl border bg-card">
                    {shown.map((listing) => (
                      <li key={listing.id} className="relative flex flex-wrap items-center gap-4 p-4">
                        <ListingPhoto
                          url={listing.photo_path ? state.photoUrls.get(listing.photo_path) : undefined}
                          title={listing.title}
                          className="size-20 shrink-0 rounded-md"
                        />
                        <div className="min-w-0 flex-1 basis-48">
                          <ListingStatusBadge status={listing.status} />
                          <h2 className="mt-1 font-medium break-words">
                            <Link
                              to={`/listings/${listing.id}`}
                              className="rounded-sm outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
                            >
                              {listing.title}
                            </Link>
                          </h2>
                          <p className="text-sm">
                            <span className="font-semibold">{formatPeso(listing.price)}</span>
                            <span className="text-muted-foreground"> · {CONDITION_LABELS[listing.condition]}</span>
                          </p>
                          <p className="text-sm text-muted-foreground">Listed {formatManilaDateTime(listing.created_at)}</p>
                        </div>
                        {listing.status === 'active' && (
                          <div className="flex w-full gap-2 sm:w-auto">
                            <Button asChild variant="outline" size="sm" className="flex-1 sm:flex-none">
                              <Link to={`/listings/${listing.id}/edit`}>
                                <PencilIcon /> Edit<span className="sr-only"> {listing.title}</span>
                              </Link>
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="flex-1 text-destructive hover:text-destructive sm:flex-none"
                              disabled={busyId === listing.id}
                              onClick={() => handleWithdraw(listing)}
                            >
                              {busyId === listing.id ? 'Withdrawing…' : 'Withdraw'}
                              <span className="sr-only"> {listing.title}</span>
                            </Button>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </TabsContent>
            )
          })}
        </Tabs>
      )}
    </section>
  )
}
