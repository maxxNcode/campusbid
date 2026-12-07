import { createElement } from 'react'
import { categoryIcon } from '../lib/category-icons'
import { Link } from 'react-router'
import { CONDITION_LABELS, LISTING_STATUS_LABELS, formatPeso, timeLeft, type ItemCondition } from '../lib/listing-rules'
import type { Listing } from '../types/database'
import ListingPhoto from './ListingPhoto'
import { initials } from '../lib/initials'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from './ui/avatar'

const CONDITION_TONE: Record<ItemCondition, string> = {
  new: 'bg-white/95 text-emerald-800',
  like_new: 'bg-white/95 text-emerald-800',
  good: 'bg-white/95 text-brand-ink',
  fair: 'bg-white/95 text-amber-900',
  poor: 'bg-white/95 text-red-800',
} as Record<ItemCondition, string>

export function ConditionChip({ condition, className }: { condition: ItemCondition; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm backdrop-blur',
        CONDITION_TONE[condition] ?? 'bg-white/95 text-foreground',
        className,
      )}
    >
      {CONDITION_LABELS[condition]}
    </span>
  )
}

// Shop-style card: photo with the condition on it, price first, then the item,
// then the seller. The title link stretches over the whole card.
export default function ListingCard({
  listing,
  sellerName,
  photoUrl,
}: {
  listing: Listing
  sellerName?: string
  photoUrl?: string
}) {
  return (
    <article className="group surface relative flex h-full min-w-0 flex-col overflow-hidden transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-lift focus-within:shadow-lift">
      <div className="relative overflow-hidden bg-muted">
        <ListingPhoto
          url={photoUrl}
          title={listing.title}
          className="aspect-[4/5] w-full transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
        <ConditionChip condition={listing.condition} className="absolute top-2.5 left-2.5" />
        {listing.status !== 'active' && (
          <span className="absolute inset-x-0 bottom-0 bg-foreground/85 px-3 py-1.5 text-xs font-semibold text-background">
            {LISTING_STATUS_LABELS[listing.status]}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3 sm:p-3.5">
        {listing.sale_mode === 'bid' ? <BidLine listing={listing} /> : (
          <p className="text-base font-bold tracking-tight tabular-nums sm:text-[17px]">{formatPeso(listing.price)}</p>
        )}
        <h2 className="text-sm leading-snug font-medium">
          <Link
            to={`/listings/${listing.id}`}
            className="line-clamp-2 rounded-sm outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-[3px] focus-visible:after:ring-ring/60"
          >
            {listing.title}
          </Link>
        </h2>
        <p className="truncate text-xs text-muted-foreground">{listing.program}</p>
        {sellerName && <SellerChip name={sellerName} className="mt-auto border-t pt-2.5" />}
      </div>
    </article>
  )
}

// "Current bid ₱X · N bids · ends in 3h 10m" for bid listings.
export function BidLine({ listing }: { listing: Listing }) {
  const left = listing.bid_ends_at ? timeLeft(listing.bid_ends_at) : null
  const hasBids = listing.bid_count > 0
  return (
    <div>
      <p className="text-[11px] font-semibold text-primary">{hasBids ? 'Current bid' : 'Starting bid'}</p>
      <p className="text-base font-bold tracking-tight tabular-nums sm:text-[17px]">
        {formatPeso(hasBids ? Number(listing.current_bid) : Number(listing.starting_bid))}
      </p>
      <p className="text-xs text-muted-foreground tabular-nums">
        {listing.bid_count} {listing.bid_count === 1 ? 'bid' : 'bids'} · {left ? `ends in ${left}` : 'bidding ended'}
      </p>
    </div>
  )
}

export function SellerChip({ name, className, note }: { name: string; className?: string; note?: string }) {
  return (
    <span className={cn('flex min-w-0 items-center gap-2', note ? '' : 'pt-1', className)}>
      <Avatar className={note ? 'size-11' : 'size-6'}>
        <AvatarFallback className={cn('bg-brand-soft font-semibold text-brand-ink', note ? 'text-sm' : 'text-[10px]')}>
          {initials(name)}
        </AvatarFallback>
      </Avatar>
      <span className="min-w-0">
        <span className={note ? 'block truncate font-semibold' : 'block truncate text-xs text-muted-foreground'}>{name}</span>
        {note && <span className="block text-sm text-muted-foreground">{note}</span>}
      </span>
    </span>
  )
}

// The category's icon, picked by name.
export function CategoryGlyph({ name, className }: { name: string; className?: string }) {
  return createElement(categoryIcon(name), { className, 'aria-hidden': true })
}
