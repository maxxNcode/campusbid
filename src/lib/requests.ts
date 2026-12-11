import { supabase } from './supabase'
import { fetchMyListings } from './listings'
import { demo, demoMode } from './demo'
import type { Listing, MeetupPlace, PurchaseRequest } from '../types/database'

// Blank optional text is sent as SQL null. The generated types list every
// function argument as plain text, although these functions accept null.
function optionalText(value: string): string {
  return (value.trim() === '' ? null : value) as string
}

// Messages written for people come from the database functions (error codes
// P0001, P0002 and 42501). Anything else gets a general message.
export function requestErrorMessage(error: { code?: string; message: string }): string {
  if (error.code === 'P0001' || error.code === 'P0002' || error.code === '42501') return error.message
  return 'Something went wrong. Check your connection and try again.'
}

export async function fetchMeetupPlaces(): Promise<MeetupPlace[]> {
  if (demoMode) return demo.fetchMeetupPlaces()
  const { data, error } = await supabase
    .from('meetup_places')
    .select('*')
    .eq('is_active', true)
    .order('sort_order')
    .order('name')
  if (error) throw error
  return data
}

export async function fetchMyRequestForListing(listingId: number, buyerId: string): Promise<PurchaseRequest | null> {
  if (demoMode) return demo.fetchMyRequestForListing(listingId)
  const { data, error } = await supabase
    .from('purchase_requests')
    .select('*')
    .eq('listing_id', listingId)
    .eq('buyer_id', buyerId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data
}

// The seller's accepted or completed request on one of their listings (the
// one with the open chat), or null.
export async function fetchDealRequestForListing(listingId: number): Promise<PurchaseRequest | null> {
  if (demoMode) {
    const { requests } = demo.fetchRequestsReceived()
    return requests.find((request) => request.listing_id === listingId && (request.status === 'accepted' || request.status === 'completed')) ?? null
  }
  const { data, error } = await supabase
    .from('purchase_requests')
    .select('*')
    .eq('listing_id', listingId)
    .in('status', ['accepted', 'completed'])
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function fetchRequest(id: number): Promise<PurchaseRequest | null> {
  if (demoMode) return demo.fetchRequest(id)
  const { data, error } = await supabase.from('purchase_requests').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return data
}

export async function sendPurchaseRequest(
  listingId: number,
  note: string,
  place: string,
  meetupIso: string,
): Promise<PurchaseRequest> {
  if (demoMode) return demo.sendPurchaseRequest(listingId, note, place, meetupIso)
  const { data, error } = await supabase.rpc('send_purchase_request', {
    target_listing_id: listingId,
    request_note: optionalText(note),
    place,
    meetup_time: meetupIso,
  })
  if (error) throw error
  return data
}

export async function acceptPurchaseRequest(id: number): Promise<PurchaseRequest> {
  if (demoMode) return demo.acceptPurchaseRequest(id)
  const { data, error } = await supabase.rpc('accept_purchase_request', { target_request_id: id })
  if (error) throw error
  return data
}

export async function declinePurchaseRequest(id: number, reason: string): Promise<PurchaseRequest> {
  if (demoMode) return demo.declinePurchaseRequest(id, reason)
  const { data, error } = await supabase.rpc('decline_purchase_request', {
    target_request_id: id,
    decline_reason: optionalText(reason),
  })
  if (error) throw error
  return data
}

export async function cancelPurchaseRequest(id: number, reason: string): Promise<PurchaseRequest> {
  if (demoMode) return demo.cancelPurchaseRequest(id, reason)
  const { data, error } = await supabase.rpc('cancel_purchase_request', { target_request_id: id, cancel_reason: reason })
  if (error) throw error
  return data
}

export async function completePurchaseRequest(id: number): Promise<PurchaseRequest> {
  if (demoMode) return demo.completePurchaseRequest(id)
  const { data, error } = await supabase.rpc('complete_purchase_request', { target_request_id: id })
  if (error) throw error
  return data
}

// Requests on the signed-in member's own listings, newest first.
export async function fetchRequestsReceived(userId: string): Promise<{ requests: PurchaseRequest[]; listings: Map<number, Listing> }> {
  if (demoMode) return demo.fetchRequestsReceived()
  const mine = await fetchMyListings(userId)
  const listings = new Map(mine.map((listing) => [listing.id, listing]))
  if (mine.length === 0) return { requests: [], listings }
  const { data, error } = await supabase
    .from('purchase_requests')
    .select('*')
    .in('listing_id', [...listings.keys()])
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
  if (error) throw error
  return { requests: data, listings }
}

// Requests the signed-in member sent as a buyer, newest first.
export async function fetchMyRequests(userId: string): Promise<{ requests: PurchaseRequest[]; listings: Map<number, Listing> }> {
  if (demoMode) return demo.fetchMyRequests()
  const { data, error } = await supabase
    .from('purchase_requests')
    .select('*')
    .eq('buyer_id', userId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
  if (error) throw error
  const listings = new Map<number, Listing>()
  const ids = [...new Set(data.map((request) => request.listing_id))]
  if (ids.length > 0) {
    const { data: rows, error: listingError } = await supabase.from('listings').select('*').in('id', ids)
    if (listingError) throw listingError
    for (const listing of rows) listings.set(listing.id, listing)
  }
  return { requests: data, listings }
}
