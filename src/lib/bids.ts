import { supabase } from './supabase'
import { demo, demoMode } from './demo'
import type { Bid, Listing, PurchaseRequest } from '../types/database'

// Bids on one listing, highest first.
export async function fetchBids(listingId: number): Promise<Bid[]> {
  if (demoMode) return demo.fetchBids(listingId)
  const { data, error } = await supabase
    .from('bids')
    .select('*')
    .eq('listing_id', listingId)
    .order('amount', { ascending: false })
    .order('created_at', { ascending: true })
  if (error) throw error
  return data
}

export async function placeBid(listingId: number, amount: number): Promise<Bid> {
  if (demoMode) return demo.placeBid(listingId, amount)
  const { data, error } = await supabase.rpc('place_bid', { target_listing_id: listingId, bid_amount: amount })
  if (error) throw error
  return data
}

export async function acceptWinningBid(listingId: number, place: string, meetupIso: string): Promise<PurchaseRequest> {
  if (demoMode) return demo.acceptWinningBid(listingId, place, meetupIso)
  const { data, error } = await supabase.rpc('accept_winning_bid', {
    target_listing_id: listingId,
    place,
    meetup_time: meetupIso,
  })
  if (error) throw error
  return data
}

export type MyBid = { listing: Listing; myTopBid: number; leading: boolean }

// Listings the member has bid on, with their own highest bid and whether
// they are leading. Newest bid first.
export async function fetchMyBids(userId: string): Promise<MyBid[]> {
  if (demoMode) return demo.fetchMyBids()
  const { data, error } = await supabase
    .from('bids')
    .select('*')
    .eq('bidder_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw error
  const top = new Map<number, number>()
  for (const bid of data) top.set(bid.listing_id, Math.max(top.get(bid.listing_id) ?? 0, Number(bid.amount)))
  if (top.size === 0) return []
  const { data: rows, error: listingError } = await supabase.from('listings').select('*').in('id', [...top.keys()])
  if (listingError) throw listingError
  const byId = new Map(rows.map((listing) => [listing.id, listing]))
  return [...top.keys()]
    .filter((id) => byId.has(id))
    .map((id) => {
      const listing = byId.get(id)!
      return { listing, myTopBid: top.get(id)!, leading: listing.high_bidder_id === userId }
    })
}
