import { useEffect, useState, type ReactNode } from 'react'
import { CheckCircle2Icon } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router'
import { useAuth } from '../lib/auth-context'
import { formatManilaDateTime } from '../lib/format'
import { CONDITION_LABELS, LISTING_STATUS_LABELS, formatPeso } from '../lib/listing-rules'
import { fetchCategories, fetchListing, fetchMemberNames, signedPhotoUrls } from '../lib/listings'
import { fetchMyRequestForListing } from '../lib/requests'
import { REQUEST_STATUS_LABELS } from '../lib/request-rules'
import { EmptyState, ErrorNotice, ListingStatusBadge, Loading, RequestStatusBadge } from '../components/ui'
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
import { Separator } from '../components/ui/separator'
import RequestForm from '../components/RequestForm'
import type { Listing, PurchaseRequest } from '../types/database'

type Details = {
  listing: Listing
  categoryName: string
  sellerName: string
  photoUrl?: string
  myRequest: PurchaseRequest | null
}

type LoadState = { kind: 'loading' } | { kind: 'missing' } | { kind: 'error' } | { kind: 'ready'; details: Details }

export default function ListingDetailsPage() {
  const { id } = useParams()
  const listingId = Number(id)
  const { session } = useAuth()
  const location = useLocation()
  const saved = (location.state as { saved?: string } | null)?.saved
  const [state, setState] = useState<LoadState>({ kind: 'loading' })

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const listing = Number.isInteger(listingId) ? await fetchListing(listingId) : null
        if (!listing) {
          if (!cancelled) setState({ kind: 'missing' })
          return
        }
        const userId = session?.user.id
        const [categories, names, urls, myRequest] = await Promise.all([
          fetchCategories(),
          fetchMemberNames([listing.seller_id]),
          signedPhotoUrls(listing.photo_path ? [listing.photo_path] : []),
          userId && listing.seller_id !== userId ? fetchMyRequestForListing(listing.id, userId) : Promise.resolve(null),
        ])
        if (cancelled) return
        setState({
          kind: 'ready',
          details: {
            listing,
            categoryName: categories.find((category) => category.id === listing.category_id)?.name ?? 'Uncategorised',
            sellerName: names.get(listing.seller_id) ?? 'A CampusBid member',
            photoUrl: listing.photo_path ? urls.get(listing.photo_path) : undefined,
            myRequest,
          },
        })
      } catch {
        if (!cancelled) setState({ kind: 'error' })
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [listingId, session?.user.id])


  if (state.kind === 'loading') return <Loading>Loading the listing…</Loading>
  if (state.kind === 'error') return <ErrorNotice>Could not load this listing. Check your connection and reload.</ErrorNotice>
  if (state.kind === 'missing') {
    return (
      <EmptyState
        title="Listing not found"
        action={
          <Button asChild>
            <Link to="/">Back to Browse</Link>
          </Button>
        }
      >
        This listing does not exist or is no longer open to browse.
      </EmptyState>
    )
  }

  const { listing, categoryName, sellerName, photoUrl, myRequest } = state.details
  const isOwner = listing.seller_id === session?.user.id
  const defects = listing.known_defects.trim()
  const details: [string, ReactNode][] = [
    ['Status', <ListingStatusBadge key="s" status={listing.status} />],
    ['Condition', CONDITION_LABELS[listing.condition]],
    ['Category', categoryName],
    ['For program', listing.program],
    ...(listing.model_or_edition ? [['Model or edition', listing.model_or_edition] as [string, ReactNode]] : []),
    ...(listing.included_parts ? [['Included or missing parts', listing.included_parts] as [string, ReactNode]] : []),
    ['Listed', formatManilaDateTime(listing.created_at)],
  ]

  return (
    <article>
      {saved && (
        <Alert role="status" className="mb-4">
          <CheckCircle2Icon />
          <AlertDescription>{saved === 'created' ? 'Your listing is published.' : 'Your changes are saved.'}</AlertDescription>
        </Alert>
      )}
      <Breadcrumb className="mb-4">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to="/">Browse</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to={`/?category=${listing.category_id}`}>{categoryName}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem className="min-w-0">
            <BreadcrumbPage className="truncate">{listing.title}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
          <ListingPhoto url={photoUrl} title={listing.title} className="aspect-[4/3] w-full rounded-lg lg:aspect-[5/4]" />
          <StockNote photoPath={listing.photo_path} className="mt-2" />
        </div>

        <div className="min-w-0 space-y-5">
          <Card className="gap-4 py-5">
            <CardContent className="space-y-4 px-5">
              <div>
                <p className="text-2xl font-semibold">{formatPeso(listing.price)}</p>
                <p className="text-sm text-muted-foreground">Fixed price. Paid in person at the meetup.</p>
              </div>
              <dl className="divide-y text-sm">
                {details.map(([label, value]) => (
                  <div key={label} className="flex items-start justify-between gap-4 py-2">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="text-right font-medium break-words">{value}</dd>
                  </div>
                ))}
              </dl>
              <Separator />
              <div>
                <h1 className="text-lg font-semibold break-words">{listing.title}</h1>
                <p className="mt-2 text-sm break-words whitespace-pre-line">{listing.description}</p>
                <p className="mt-3 text-sm break-words">
                  <span className="font-medium">Known defects:</span> {defects || 'None stated.'}
                </p>
              </div>

              {isOwner ? (
                <div className="space-y-3 border-t pt-4">
                  <h2 className="font-semibold">This is your listing</h2>
                  {listing.status === 'active' ? (
                    <div className="flex flex-wrap gap-2">
                      <Button asChild>
                        <Link to={`/listings/${listing.id}/edit`}>Edit listing</Link>
                      </Button>
                      <Button asChild variant="outline">
                        <Link to="/my-listings">Go to My Listings</Link>
                      </Button>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">Only available listings can be edited.</p>
                  )}
                </div>
              ) : myRequest && (myRequest.status === 'pending' || myRequest.status === 'accepted' || listing.status !== 'active') ? (
                <div className="space-y-3 border-t pt-4">
                  <h2 className="font-semibold">You already requested this item</h2>
                  <p className="flex items-center gap-2 text-sm">
                    Request status: <RequestStatusBadge status={myRequest.status} />
                  </p>
                  <Button asChild variant="outline" className="w-full">
                    <Link to={`/requests/${myRequest.id}`}>View your request</Link>
                  </Button>
                </div>
              ) : listing.status === 'active' ? (
                <div className="space-y-3 border-t pt-4">
                  {myRequest && (
                    <p className="text-sm text-muted-foreground">
                      Your last request was {REQUEST_STATUS_LABELS[myRequest.status].toLowerCase()}.{' '}
                      <Link className="underline underline-offset-4" to={`/requests/${myRequest.id}`}>
                        View it
                      </Link>
                      . You can send a new one.
                    </p>
                  )}
                  <RequestForm listingId={listing.id} priceText={formatPeso(listing.price)} />
                </div>
              ) : (
                <p className="border-t pt-4 text-sm">
                  This item is not open for new requests. Status: <strong>{LISTING_STATUS_LABELS[listing.status]}</strong>.
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="py-4">
            <CardContent className="px-5">
              <SellerChip name={isOwner ? `${sellerName} (you)` : sellerName} note={`Listed ${formatManilaDateTime(listing.created_at)}`} />
            </CardContent>
          </Card>
        </div>
      </div>
    </article>
  )
}
