import { useEffect, useState } from 'react'
import { GavelIcon } from '@phosphor-icons/react'
import { Link } from 'react-router'
import { fetchMyBids, type MyBid } from '../lib/bids'
import { biddingEnded, formatPeso, timeLeft } from '../lib/listing-rules'
import { StatusPill } from './ui'

// "My bids" on the buyer's requests page: each listing the member bid on,
// their best bid, the current high bid and whether they lead or were outbid.
export default function MyBids({ userId }: { userId: string }) {
  const [rows, setRows] = useState<MyBid[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetchMyBids(userId).then(
      (next) => !cancelled && setRows(next),
      () => !cancelled && setFailed(true),
    )
    return () => {
      cancelled = true
    }
  }, [userId])

  if (failed) return <p className="mb-6 text-sm text-muted-foreground">Could not load your bids. Reload the page.</p>
  if (!rows || rows.length === 0) return null

  return (
    <section className="card mb-6 border border-base-300 bg-base-100 p-4 shadow-card sm:p-5" aria-labelledby="my-bids-heading">
      <h2 id="my-bids-heading" className="mb-3 flex items-center gap-2 text-lg font-semibold">
        <GavelIcon className="size-5 text-brand" weight="duotone" aria-hidden="true" /> My bids
      </h2>
      <ul className="divide-y divide-base-300">
        {rows.map(({ listing, myTopBid, leading }) => {
          const ended = biddingEnded(listing)
          const left = listing.bid_ends_at ? timeLeft(listing.bid_ends_at) : null
          const label =
            listing.status !== 'active'
              ? leading
                ? 'Won'
                : 'Closed'
              : leading
                ? ended
                  ? 'Winning, waiting for seller'
                  : 'Leading'
                : 'Outbid'
          const tone = label === 'Outbid' ? 'amber' : label === 'Closed' ? 'grey' : 'green'
          return (
            <li key={listing.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0">
                <Link to={`/listings/${listing.id}`} className="block truncate font-medium underline-offset-4 hover:underline">
                  {listing.title}
                </Link>
                <p className="text-sm text-muted-foreground tabular-nums">
                  Your bid {formatPeso(myTopBid)} · High {formatPeso(Number(listing.current_bid))} ·{' '}
                  {ended || listing.status !== 'active' ? 'bidding ended' : `ends in ${left}`}
                </p>
              </div>
              <StatusPill tone={tone}>{label}</StatusPill>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
