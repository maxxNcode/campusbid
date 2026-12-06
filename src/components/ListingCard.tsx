import { Link } from 'react-router'
import { CONDITION_LABELS, LISTING_STATUS_LABELS, formatPeso } from '../lib/listing-rules'
import type { Listing } from '../types/database'
import ListingPhoto from './ListingPhoto'
import { initials } from '../lib/initials'
import { Avatar, AvatarFallback } from './ui/avatar'

// Vinted-style card: member on top, tall photo, price first, then the item.
// The title link stretches over the whole card.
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
    <article className="group relative min-w-0">
      {sellerName && <SellerChip name={sellerName} className="mb-2" />}
      <div className="relative overflow-hidden rounded-md bg-muted">
        <ListingPhoto
          url={photoUrl}
          title={listing.title}
          className="aspect-[4/5] w-full transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {listing.status !== 'active' && (
          <span className="absolute inset-x-0 bottom-0 bg-foreground/85 px-2 py-1 text-xs font-medium text-background">
            {LISTING_STATUS_LABELS[listing.status]}
          </span>
        )}
      </div>
      <p className="mt-2 text-[15px] font-semibold">{formatPeso(listing.price)}</p>
      <p className="text-sm text-muted-foreground">
        {CONDITION_LABELS[listing.condition]} · {listing.program}
      </p>
      <h2 className="text-sm font-normal">
        <Link
          to={`/listings/${listing.id}`}
          className="line-clamp-2 rounded-sm outline-none after:absolute after:inset-0 after:rounded-md hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {listing.title}
        </Link>
      </h2>
    </article>
  )
}

export function SellerChip({ name, className, note }: { name: string; className?: string; note?: string }) {
  return (
    <span className={`flex min-w-0 items-center gap-2 ${className ?? ''}`}>
      <Avatar className={note ? 'size-10' : 'size-6'}>
        <AvatarFallback className={`bg-secondary font-medium ${note ? 'text-sm' : 'text-[10px]'}`}>{initials(name)}</AvatarFallback>
      </Avatar>
      <span className="min-w-0">
        <span className={note ? 'block truncate font-semibold' : 'block truncate text-sm text-muted-foreground'}>{name}</span>
        {note && <span className="block text-sm text-muted-foreground">{note}</span>}
      </span>
    </span>
  )
}
