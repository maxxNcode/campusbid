// Bidding in the offline demo store: the same cases as tests/bids.test.ts,
// which checks place_bid() and accept_winning_bid() in the real database.
// No database or browser needed: the store is a plain object and the clock is fixed.
import { describe, expect, it } from 'vitest'
import {
  demoAcceptWinningBid,
  demoBids,
  demoCompleteRequest,
  demoCreateListing,
  demoListing,
  demoMyBids,
  demoPlaceBid,
  demoSendRequest,
  demoUpdateListing,
  seedDemoData,
  type DemoData,
  type ListingColumns,
} from '../src/lib/demo/store.ts'

// 2026-11-23 09:00 Manila (01:00 UTC).
const NOW = new Date('2026-11-23T01:00:00Z')
const HOUR = 60 * 60 * 1000
const at = (ms: number) => new Date(NOW.getTime() + ms)
const TOMORROW_10AM = '2026-11-24T10:00:00+08:00'
const PLACE = 'Canteen seating area'
const SELLER = 'demo-seller'
const BUYER = 'demo-buyer'
const ADMIN = 'demo-admin'
const PENDING = 'demo-pending'

const columns = (mode: 'fixed' | 'bid', endsInMs = 2 * HOUR): ListingColumns => ({
  title: 'Bid test item',
  description: 'Made by the offline bidding tests.',
  category_id: 1,
  program: 'BS Information Technology',
  price: 100,
  condition: 'good',
  model_or_edition: null,
  included_parts: null,
  known_defects: 'None known',
  photo_path: 'demo-seller/test.jpg',
  ...(mode === 'bid'
    ? { sale_mode: 'bid', starting_bid: 100, min_increment: 10, bid_ends_at: at(endsInMs).toISOString() }
    : {}),
})

function setup(mode: 'fixed' | 'bid' = 'bid') {
  const data = seedDemoData(NOW)
  const listing = demoCreateListing(data, SELLER, columns(mode), NOW)
  return { data, id: listing.id }
}

const error = (run: () => unknown) => {
  try {
    run()
  } catch (caught) {
    return caught as Error & { code: string }
  }
  throw new Error('expected an error')
}

const row = (data: DemoData, id: number) => data.listings.find((listing) => listing.id === id)!

describe('offline demo: bidding', () => {
  it('seeds the same bid listings as reset:demo, one already ended with bids', () => {
    const data = seedDemoData(NOW)
    const bidListings = data.listings.filter((listing) => listing.sale_mode === 'bid')
    expect(bidListings.length).toBeGreaterThanOrEqual(3)
    const ended = bidListings.find((listing) => new Date(listing.bid_ends_at!) <= NOW && listing.bid_count > 0)
    expect(ended?.title).toBe('T-square, 24 inch')
    expect(ended?.current_bid).toBe(200)
    expect(ended?.high_bidder_id).toBe(BUYER)
    expect(ended?.price).toBe(ended?.starting_bid)
    expect(demoBids(data, BUYER, ended!.id).map((bid) => bid.amount)).toEqual([200, 180])
    for (const listing of bidListings) {
      expect(data.bids.filter((bid) => bid.listing_id === listing.id)).toHaveLength(listing.bid_count)
    }
  })

  it('refuses a bid on your own listing and from an unapproved member', () => {
    const { data, id } = setup()
    expect(error(() => demoPlaceBid(data, SELLER, id, 150, NOW)).message).toMatch(/own item/i)
    expect(error(() => demoPlaceBid(data, PENDING, id, 150, NOW)).code).toBe('42501')
  })

  it('refuses a bid on a fixed-price listing, and requests on a bid listing', () => {
    const fixed = setup('fixed')
    expect(error(() => demoPlaceBid(fixed.data, BUYER, fixed.id, 150, NOW)).message).toMatch(/fixed price/i)
    const bid = setup()
    expect(error(() => demoSendRequest(bid.data, BUYER, bid.id, null, PLACE, TOMORROW_10AM, NOW)).message).toMatch(
      /bidding/i,
    )
  })

  it('needs the starting bid first, then the high bid plus the increment', () => {
    const { data, id } = setup()
    expect(error(() => demoPlaceBid(data, BUYER, id, 99.99, NOW)).message).toMatch(/at least ₱100\.00/)
    expect(error(() => demoPlaceBid(data, BUYER, id, 100.005, NOW)).message).toMatch(/two decimals/i)
    expect(demoPlaceBid(data, BUYER, id, 100, NOW).amount).toBe(100)
    expect(error(() => demoPlaceBid(data, ADMIN, id, 105, NOW)).message).toMatch(/at least ₱110\.00/)
    expect(error(() => demoPlaceBid(data, BUYER, id, 200, NOW)).message).toMatch(/already have the highest/i)
    demoPlaceBid(data, ADMIN, id, 110, NOW)
    expect(row(data, id)).toMatchObject({ current_bid: 110, bid_count: 2, high_bidder_id: ADMIN })
    expect(demoBids(data, BUYER, id).map((bid) => [bid.bidder_id, bid.amount])).toEqual([
      [ADMIN, 110],
      [BUYER, 100],
    ])
    const mine = (who: string) => demoMyBids(data, who).find((entry) => entry.listing.id === id)
    expect(mine(BUYER)).toMatchObject({ myTopBid: 100, leading: false })
    expect(mine(ADMIN)).toMatchObject({ myTopBid: 110, leading: true })
  })

  it('refuses bids after the end time', () => {
    const { data, id } = setup()
    expect(error(() => demoPlaceBid(data, BUYER, id, 150, at(2 * HOUR))).message).toMatch(/ended/i)
  })

  it('locks the bid settings once there are bids', () => {
    const { data, id } = setup()
    demoPlaceBid(data, BUYER, id, 100, NOW)
    const change = { ...columns('bid'), bid_ends_at: row(data, id).bid_ends_at, min_increment: 1 }
    expect(error(() => demoUpdateListing(data, SELLER, id, change, NOW)).message).toMatch(/already has bids/i)
    expect(row(data, id).min_increment).toBe(10)
  })

  it('checks the end time on create: at least 10 minutes away, at most 30 days', () => {
    const data = seedDemoData(NOW)
    expect(error(() => demoCreateListing(data, SELLER, columns('bid', 5 * 60 * 1000), NOW)).message).toMatch(
      /at least 10 minutes/i,
    )
    expect(error(() => demoCreateListing(data, SELLER, columns('bid', 31 * 24 * HOUR), NOW)).message).toMatch(
      /at most 30 days/i,
    )
  })

  it('two bidders bidding the same amount: exactly one gets in', () => {
    const { data, id } = setup()
    const results = [BUYER, ADMIN].map((who) => {
      try {
        return demoPlaceBid(data, who, id, 100, NOW)
      } catch {
        return null
      }
    })
    const ok = results.filter((result) => result !== null)
    expect(ok).toHaveLength(1)
    expect(data.bids.filter((bid) => bid.listing_id === id)).toHaveLength(1)
    expect(row(data, id).bid_count).toBe(1)
    expect(row(data, id).high_bidder_id).toBe(ok[0]!.bidder_id)
  })

  it('accepting the winning bid creates an accepted request at the bid price', () => {
    const { data, id } = setup()
    demoPlaceBid(data, BUYER, id, 100, NOW)
    demoPlaceBid(data, ADMIN, id, 130, NOW)
    expect(error(() => demoAcceptWinningBid(data, SELLER, id, PLACE, TOMORROW_10AM, NOW)).message).toMatch(
      /still open/i,
    )
    const ended = at(3 * HOUR)
    expect(error(() => demoAcceptWinningBid(data, BUYER, id, PLACE, TOMORROW_10AM, ended)).code).toBe('42501')

    const accepted = demoAcceptWinningBid(data, SELLER, id, PLACE, TOMORROW_10AM, ended)
    expect(accepted).toMatchObject({ status: 'accepted', buyer_id: ADMIN, price_seen: 130, note: 'Winning bid' })
    expect(row(data, id).status).toBe('reserved')
    // The winner still sees the listing; the outbid member no longer does.
    expect(demoListing(data, ADMIN, id)).not.toBeNull()

    // The existing handover step finishes the sale.
    demoCompleteRequest(data, SELLER, accepted.id, ended)
    expect(row(data, id).status).toBe('sold')
  })

  it('the seeded ended auction can be accepted by its seller', () => {
    const data = seedDemoData(NOW)
    const ended = data.listings.find((listing) => listing.title === 'T-square, 24 inch')!
    const accepted = demoAcceptWinningBid(data, ended.seller_id, ended.id, PLACE, TOMORROW_10AM, NOW)
    expect(accepted).toMatchObject({ buyer_id: BUYER, price_seen: 200, status: 'accepted' })
  })

  it('an ended auction with no bids cannot be accepted and can be relisted or switched to a fixed price', () => {
    const { data, id } = setup()
    const ended = at(3 * HOUR)
    expect(error(() => demoAcceptWinningBid(data, SELLER, id, PLACE, TOMORROW_10AM, ended)).message).toMatch(
      /nobody bid/i,
    )
    const relist = { ...columns('bid'), bid_ends_at: at(5 * HOUR).toISOString() }
    expect(demoUpdateListing(data, SELLER, id, relist, ended)?.bid_ends_at).toBe(relist.bid_ends_at)
    expect(demoPlaceBid(data, BUYER, id, 100, at(4 * HOUR)).amount).toBe(100)

    const other = setup()
    const fixed = { ...columns('fixed'), sale_mode: 'fixed' as const, price: 90 }
    const switched = demoUpdateListing(other.data, SELLER, other.id, fixed, ended)
    expect(switched).toMatchObject({ sale_mode: 'fixed', price: 90 })
  })
})
