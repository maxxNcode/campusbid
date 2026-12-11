import { useEffect, useState, type ReactNode } from 'react'
import { BinocularsIcon, CheckCircleIcon, HandCoinsIcon, MapPinIcon, PencilSimpleIcon, ShieldCheckIcon, WarningIcon } from '@phosphor-icons/react'

import { Link, useLocation, useParams } from 'react-router'
import { useAuth } from '../lib/auth-context'
import { formatManilaDateTime } from '../lib/format'
import { CONDITION_LABELS, LISTING_STATUS_LABELS, formatPeso } from '../lib/listing-rules'
import { fetchCategories, fetchListing, fetchMemberNames, signedPhotoUrls } from '../lib/listings'
import { fetchDealRequestForListing, fetchMyRequestForListing } from '../lib/requests'
import { REQUEST_STATUS_LABELS } from '../lib/request-rules'
import { EmptyState, ErrorNotice, ListingStatusBadge, Loading, RequestStatusBadge, SuccessNotice } from '../components/ui'
import ListingPhoto from '../components/ListingPhoto'
import { CategoryGlyph, ConditionChip, SellerChip } from '../components/ListingCard'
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
import RequestForm from '../components/RequestForm'
import BidPanel from '../components/BidPanel'
import type { Listing, PurchaseRequest } from '../types/database'

type Details = {
  listing: Listing
  categoryName: string
  sellerName: string
  photoUrl?: string
  myRequest: PurchaseRequest | null
  // For the seller: the accepted or completed request, which has the chat.
  dealRequest: PurchaseRequest | null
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
        const isSeller = Boolean(userId) && listing.seller_id === userId
        const [categories, names, urls, myRequest, dealRequest] = await Promise.all([
          fetchCategories(),
          fetchMemberNames([listing.seller_id]),
          signedPhotoUrls(listing.photo_path ? [listing.photo_path] : []),
          userId && listing.seller_id !== userId ? fetchMyRequestForListing(listing.id, userId) : Promise.resolve(null),
          isSeller && listing.status !== 'active' ? fetchDealRequestForListing(listing.id).catch(() => null) : Promise.resolve(null),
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
            dealRequest,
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
        icon={BinocularsIcon}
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

  const { listing, categoryName, sellerName, photoUrl, myRequest, dealRequest } = state.details
  const isOwner = listing.seller_id === session?.user.id
  const defects = listing.known_defects.trim()
  // "None" or "None known" is the seller saying there are no defects, so it is shown in green.
  const hasDefects = defects !== "" && !/^(none|none known|no known defects|no defects|n\/?a)\.?$/i.test(defects)
  const specs: [string, ReactNode][] = [
    ['Condition', CONDITION_LABELS[listing.condition]],
    ['Category', categoryName],
    ['For program', listing.program],
    ...(listing.model_or_edition ? [['Model or edition', listing.model_or_edition] as [string, ReactNode]] : []),
    ...(listing.included_parts ? [['Included or missing parts', listing.included_parts] as [string, ReactNode]] : []),
    ['Status', <ListingStatusBadge key="s" status={listing.status} />],
    ['Listed', formatManilaDateTime(listing.created_at)],
  ]

  return (
    <article>
      {saved && <SuccessNotice>{saved === 'created' ? 'Your listing is published.' : 'Your changes are saved.'}</SuccessNotice>}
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

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8">
        {/* Photo */}
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <div className="relative overflow-hidden rounded-2xl border bg-cream shadow-card">
            <ListingPhoto url={photoUrl} title={listing.title} className="aspect-[4/3] w-full" />
            <div className="absolute top-3 left-3 flex flex-wrap gap-2">
              <ConditionChip condition={listing.condition} className="text-xs" />
            </div>
            {listing.status !== 'active' && (
              <span className="absolute inset-x-0 bottom-0 bg-foreground/85 px-4 py-2 text-sm font-semibold text-background">
                {LISTING_STATUS_LABELS[listing.status]}
              </span>
            )}
          </div>
          <StockNote photoPath={listing.photo_path} className="mt-2" />
        </div>

        {/* Buy box: second on phones, a sticky column on wide screens. */}
        <aside className="min-w-0 space-y-4 lg:sticky lg:top-32 lg:col-start-2 lg:row-span-2 lg:row-start-1" aria-label="Price and request">
          <div className="surface rounded-2xl p-5 sm:p-6">
            <p className="flex items-center gap-2 text-sm font-medium text-brand">
              <CategoryGlyph name={categoryName} className="size-4" /> {categoryName}
            </p>
            <h1 className="mt-2 text-2xl leading-tight font-bold break-words">{listing.title}</h1>
            {listing.sale_mode === 'bid' ? (
              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-brand">Sold by bidding. The winner pays in person at the meetup.</p>
                  <ListingStatusBadge status={listing.status} />
                </div>
                {myRequest && (
                  <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-950">
                    <p className="font-semibold">You won this item.</p>
                    <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                      <Link className="font-medium underline underline-offset-4" to={`/requests/${myRequest.id}#chat`}>
                        Chat with the seller
                      </Link>
                      <Link className="font-medium underline underline-offset-4" to={`/requests/${myRequest.id}`}>
                        View the meetup and handover
                      </Link>
                    </p>
                  </div>
                )}
                {dealRequest && (
                  <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-950">
                    <p className="font-semibold">You accepted the winning bid.</p>
                    <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                      <Link className="font-medium underline underline-offset-4" to={`/requests/${dealRequest.id}#chat`}>
                        Chat with the buyer
                      </Link>
                      <Link className="font-medium underline underline-offset-4" to={`/requests/${dealRequest.id}`}>
                        View the meetup and handover
                      </Link>
                    </p>
                  </div>
                )}
                {isOwner && listing.status === 'active' && listing.bid_count === 0 && (
                  <Button asChild variant="outline" className="h-10 rounded-full">
                    <Link to={`/listings/${listing.id}/edit`}>
                      <PencilSimpleIcon /> Edit listing
                    </Link>
                  </Button>
                )}
                <div className="border-t pt-5">
                  <BidPanel initial={listing} userId={session?.user.id} isOwner={isOwner} />
                </div>
              </div>
            ) : (
            <>
            <div className="mt-4 flex flex-wrap items-end justify-between gap-2">
              <p className="text-[2rem] leading-none font-bold tracking-tight tabular-nums">{formatPeso(listing.price)}</p>
              <ListingStatusBadge status={listing.status} />
            </div>
            <p className="mt-1.5 text-sm text-muted-foreground">Fixed price. Paid in person at the meetup.</p>

            <div className="mt-5 border-t pt-5">
              {isOwner ? (
                <div className="space-y-3">
                  <h2 className="font-semibold">This is your listing</h2>
                  {listing.status === 'active' ? (
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Button asChild className="h-10 rounded-full">
                        <Link to={`/listings/${listing.id}/edit`}>
                          <PencilSimpleIcon /> Edit listing
                        </Link>
                      </Button>
                      <Button asChild variant="outline" className="h-10 rounded-full">
                        <Link to="/my-listings">My Listings</Link>
                      </Button>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm text-muted-foreground">Only available listings can be edited.</p>
                      {dealRequest && (
                        <Button asChild className="h-10 w-full rounded-full">
                          <Link to={`/requests/${dealRequest.id}#chat`}>Chat with the buyer</Link>
                        </Button>
                      )}
                    </>
                  )}
                </div>
              ) : myRequest && (myRequest.status === 'pending' || myRequest.status === 'accepted' || listing.status !== 'active') ? (
                <div className="space-y-3">
                  <h2 className="font-semibold">You already requested this item</h2>
                  <p className="flex items-center gap-2 text-sm">
                    Request status: <RequestStatusBadge status={myRequest.status} />
                  </p>
                  <Button asChild className="h-10 w-full rounded-full">
                    <Link to={`/requests/${myRequest.id}`}>View your request</Link>
                  </Button>
                  {myRequest.accepted_at && (
                    <Button asChild variant="outline" className="h-10 w-full rounded-full">
                      <Link to={`/requests/${myRequest.id}#chat`}>Chat with the seller</Link>
                    </Button>
                  )}
                </div>
              ) : listing.status === 'active' ? (
                <div className="space-y-3">
                  {myRequest && (
                    <p className="rounded-lg bg-muted p-3 text-sm text-muted-foreground">
                      Your last request was {REQUEST_STATUS_LABELS[myRequest.status].toLowerCase()}.{' '}
                      <Link className="font-medium text-brand underline underline-offset-4" to={`/requests/${myRequest.id}`}>
                        View it
                      </Link>
                      . You can send a new one.
                    </p>
                  )}
                  <RequestForm listingId={listing.id} priceText={formatPeso(listing.price)} />
                </div>
              ) : (
                <p className="text-sm">
                  This item is not open for new requests. Status: <strong>{LISTING_STATUS_LABELS[listing.status]}</strong>.
                </p>
              )}
            </div>
            </>
            )}
          </div>

          <div className="surface flex items-center gap-3 rounded-2xl p-4">
            <SellerChip name={isOwner ? `${sellerName} (you)` : sellerName} note="Seller, approved CampusBid member" className="min-w-0 flex-1" />
          </div>

          <ul className="grid gap-2.5 rounded-2xl bg-cream p-4 text-sm">
            {[
              [ShieldCheckIcon, 'Every member is checked in person by an admin before they can trade.'],
              [MapPinIcon, 'Meet at a public spot on campus and look the item over.'],
              [HandCoinsIcon, 'Pay the seller in person. CampusBid never handles money.'],
            ].map(([Icon, line]) => {
              const I = Icon as typeof ShieldCheckIcon
              return (
                <li key={line as string} className="flex gap-2.5">
                  <I className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
                  <span>{line as string}</span>
                </li>
              )
            })}
          </ul>
        </aside>

        {/* Description, defects and the spec table. */}
        <div className="min-w-0 space-y-4 lg:col-start-1 lg:row-start-2">
          <section className="surface rounded-2xl p-5 sm:p-6" aria-labelledby="about-heading">
            <h2 id="about-heading" className="text-lg font-semibold">
              About this item
            </h2>
            <p className="mt-2 break-words whitespace-pre-line text-foreground/90">{listing.description}</p>
            <div
              className={
                hasDefects
                  ? 'mt-5 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950'
                  : 'mt-5 flex gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950'
              }
            >
              {hasDefects ? (
                <WarningIcon className="mt-0.5 size-5 shrink-0 text-amber-700" aria-hidden="true" />
              ) : (
                <CheckCircleIcon className="mt-0.5 size-5 shrink-0 text-emerald-700" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <h3 className="font-semibold">Known defects</h3>
                <p className="mt-0.5 text-sm break-words">{defects || 'None stated by the seller.'}</p>
              </div>
            </div>
          </section>

          <section className="surface overflow-hidden rounded-2xl" aria-labelledby="specs-heading">
            <h2 id="specs-heading" className="border-b px-5 py-4 text-lg font-semibold sm:px-6">
              Item details
            </h2>
            <dl className="text-sm">
              {specs.map(([label, value], index) => (
                <div
                  key={label}
                  className={`grid gap-1 px-5 py-3 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-4 sm:px-6 ${index % 2 ? 'bg-background' : ''}`}
                >
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-medium break-words">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </article>
  )
}
