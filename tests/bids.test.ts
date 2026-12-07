// Bidding rules, on the real database:
//   - place_bid refuses your own listing, unapproved members, fixed-price
//     listings, a first bid under the starting bid, a raise under the minimum
//     increment, and any bid after the end time;
//   - two bidders bidding the same amount at the same moment: exactly one wins;
//   - fixed-price requests are refused on bid listings;
//   - accepting the winning bid creates an accepted request for the high
//     bidder at the bid amount and reserves the listing.
// Every row and user the suite creates is removed in afterAll.

import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  createTestApplicant,
  deleteTestUser,
  serviceClient,
  signedInClient,
  supabaseConfigured,
  type CampusBidClient,
} from './supabase-clients.ts'
import { manilaLocalToIso } from '../src/lib/request-rules.ts'

type Member = { client: CampusBidClient; userId: string }

const PLACE = 'Library entrance, in the open area'
const HOUR = 3600 * 1000

function meetupAt(days: number, hour = 10): string {
  const manilaNow = new Date(Date.now() + 8 * HOUR + days * 86400 * 1000)
  return manilaLocalToIso(`${manilaNow.toISOString().slice(0, 10)}T${String(hour).padStart(2, '0')}:00`) as string
}

describe.skipIf(!supabaseConfigured)('bidding', () => {
  let service: CampusBidClient
  let seller: Member
  let bidderA: Member
  let bidderB: Member
  let pending: Member
  const extraUserIds: string[] = []
  const listingIds: number[] = []

  async function approvedMember(): Promise<Member> {
    const created = await createTestApplicant(service)
    extraUserIds.push(created.userId)
    const { error } = await service.from('profiles').update({ approval_status: 'approved', reviewed_at: new Date().toISOString() }).eq('id', created.userId)
    if (error) throw new Error(error.message)
    return { client: created.client, userId: created.userId }
  }

  async function newListing(mode: 'fixed' | 'bid' = 'bid', endsInMs = 2 * HOUR): Promise<number> {
    const { data: category } = await service.from('categories').select('id').limit(1).single()
    const { data, error } = await service
      .from('listings')
      .insert({
        seller_id: seller.userId,
        category_id: category!.id,
        program: 'BS Information Technology',
        title: `Bid test item ${randomUUID().slice(0, 8)}`,
        description: 'Temporary row created by the bidding tests.',
        price: 100,
        condition: 'good',
        known_defects: 'None known',
        photo_path: `${seller.userId}/${randomUUID()}.jpg`,
        ...(mode === 'bid'
          ? { sale_mode: 'bid' as const, starting_bid: 100, min_increment: 10, bid_ends_at: new Date(Date.now() + endsInMs).toISOString() }
          : {}),
      })
      .select('id')
      .single()
    if (error) throw new Error(error.message)
    listingIds.push(data.id)
    return data.id
  }

  const bid = (m: Member, listingId: number, amount: number) =>
    m.client.rpc('place_bid', { target_listing_id: listingId, bid_amount: amount })
  const listing = async (id: number) => (await service.from('listings').select('*').eq('id', id).single()).data!
  const endNow = async (id: number) => {
    const { error } = await service.from('listings').update({ bid_ends_at: new Date(Date.now() - 1000).toISOString() }).eq('id', id)
    if (error) throw new Error(error.message)
  }

  beforeAll(async () => {
    service = serviceClient()
    seller = await signedInClient('seller@example.test')
    bidderA = await approvedMember()
    bidderB = await approvedMember()
    const applicant = await createTestApplicant(service)
    extraUserIds.push(applicant.userId)
    pending = { client: applicant.client, userId: applicant.userId }
  })

  afterAll(async () => {
    if (listingIds.length > 0) {
      await service.from('bids').delete().in('listing_id', listingIds)
      await service.from('purchase_requests').delete().in('listing_id', listingIds)
      await service.from('listings').delete().in('id', listingIds)
    }
    for (const id of extraUserIds) await deleteTestUser(service, id)
  })

  it('refuses a bid on your own listing and from an unapproved member', async () => {
    const id = await newListing()
    expect((await bid(seller, id, 150)).error?.message).toMatch(/own item/i)
    expect((await bid(pending, id, 150)).error?.code).toBe('42501')
    expect((await listing(id)).bid_count).toBe(0)
  })

  it('refuses a bid on a fixed-price listing, and requests on a bid listing', async () => {
    const fixed = await newListing('fixed')
    expect((await bid(bidderA, fixed, 150)).error?.message).toMatch(/fixed price/i)
    const auction = await newListing()
    const request = await bidderA.client.rpc('send_purchase_request', {
      target_listing_id: auction,
      request_note: 'test',
      place: PLACE,
      meetup_time: meetupAt(2),
    })
    expect(request.error?.message).toMatch(/bidding/i)
  })

  it('needs the starting bid first, then the high bid plus the increment', async () => {
    const id = await newListing()
    expect((await bid(bidderA, id, 99.99)).error?.message).toMatch(/at least ₱100\.00/)
    expect((await bid(bidderA, id, 100)).error).toBeNull()
    expect((await bid(bidderB, id, 105)).error?.message).toMatch(/at least ₱110\.00/)
    expect((await bid(bidderA, id, 200)).error?.message).toMatch(/already have the highest/i)
    expect((await bid(bidderB, id, 110)).error).toBeNull()
    const row = await listing(id)
    expect(Number(row.current_bid)).toBe(110)
    expect(row.bid_count).toBe(2)
    expect(row.high_bidder_id).toBe(bidderB.userId)
  })

  it('refuses bids after the end time', async () => {
    const id = await newListing()
    await endNow(id)
    expect((await bid(bidderA, id, 150)).error?.message).toMatch(/ended/i)
  })

  it('locks the bid settings once there are bids', async () => {
    const id = await newListing()
    expect((await bid(bidderA, id, 100)).error).toBeNull()
    const { error } = await seller.client.from('listings').update({ min_increment: 1 }).eq('id', id)
    expect(error?.message).toMatch(/already has bids/i)
  })

  it('two bidders bidding the same amount at once: exactly one gets in', async () => {
    const id = await newListing()
    const results = await Promise.all([bid(bidderA, id, 100), bid(bidderB, id, 100)])
    const ok = results.filter((result) => !result.error)
    expect(ok).toHaveLength(1)
    const { data: rows } = await service.from('bids').select('*').eq('listing_id', id)
    expect(rows).toHaveLength(1)
    const row = await listing(id)
    expect(row.bid_count).toBe(1)
    expect(row.high_bidder_id).toBe(ok[0].data!.bidder_id)
  })

  it('accepting the winning bid creates an accepted request at the bid price', async () => {
    const id = await newListing()
    expect((await bid(bidderA, id, 100)).error).toBeNull()
    expect((await bid(bidderB, id, 130)).error).toBeNull()

    const early = await seller.client.rpc('accept_winning_bid', { target_listing_id: id, place: PLACE, meetup_time: meetupAt(2) })
    expect(early.error?.message).toMatch(/still open/i)

    await endNow(id)
    const notSeller = await bidderA.client.rpc('accept_winning_bid', { target_listing_id: id, place: PLACE, meetup_time: meetupAt(2) })
    expect(notSeller.error?.code).toBe('42501')

    const accepted = await seller.client.rpc('accept_winning_bid', { target_listing_id: id, place: PLACE, meetup_time: meetupAt(2) })
    expect(accepted.error).toBeNull()
    expect(accepted.data?.status).toBe('accepted')
    expect(accepted.data?.buyer_id).toBe(bidderB.userId)
    expect(Number(accepted.data?.price_seen)).toBe(130)
    expect((await listing(id)).status).toBe('reserved')

    // The existing handover step finishes the sale.
    const done = await seller.client.rpc('complete_purchase_request', { target_request_id: accepted.data!.id })
    expect(done.error).toBeNull()
    expect((await listing(id)).status).toBe('sold')
  })

  it('an ended auction with no bids cannot be accepted and can be switched to a fixed price', async () => {
    const id = await newListing()
    await endNow(id)
    const accept = await seller.client.rpc('accept_winning_bid', { target_listing_id: id, place: PLACE, meetup_time: meetupAt(2) })
    expect(accept.error?.message).toMatch(/nobody bid/i)
    const { error } = await seller.client.from('listings').update({ sale_mode: 'fixed', price: 90 }).eq('id', id)
    expect(error).toBeNull()
    expect((await listing(id)).sale_mode).toBe('fixed')
  })
})
