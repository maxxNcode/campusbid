// Buyer-seller chat (scope change of 2026-12-11) on the real database:
//  - an outsider can neither read nor send;
//  - the buyer and seller can, once the seller has accepted (fixed price or
//    winning bid);
//  - sending before acceptance, after completion, empty and too long is refused;
//  - at most 20 messages a minute per member;
//  - only the recipient's read marking changes anything, and clients cannot
//    write to the table directly.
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

function meetupAt(days: number, hour = 10): string {
  const manilaNow = new Date(Date.now() + 8 * 3600 * 1000 + days * 86400 * 1000)
  const date = manilaNow.toISOString().slice(0, 10)
  return manilaLocalToIso(`${date}T${String(hour).padStart(2, '0')}:00`) as string
}

describe.skipIf(!supabaseConfigured)('buyer-seller chat', () => {
  let service: CampusBidClient
  let seller: Member
  let buyer: Member
  let outsider: Member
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

  async function newListing(): Promise<number> {
    const { data: category } = await service.from('categories').select('id').limit(1).single()
    const { data, error } = await service
      .from('listings')
      .insert({
        seller_id: seller.userId,
        category_id: category!.id,
        program: 'BS Information Technology',
        title: `Chat test item ${randomUUID().slice(0, 8)}`,
        description: 'Temporary row created by the chat tests.',
        price: 250,
        condition: 'good',
        known_defects: 'None known',
        photo_path: `${seller.userId}/${randomUUID()}.jpg`,
      })
      .select('id')
      .single()
    if (error) throw new Error(error.message)
    listingIds.push(data.id)
    return data.id
  }

  // A fixed-price request from the buyer, optionally accepted by the seller.
  async function newRequest(accept: boolean): Promise<number> {
    const listingId = await newListing()
    const sent = await buyer.client.rpc('send_purchase_request', {
      target_listing_id: listingId,
      request_note: 'Chat test',
      place: PLACE,
      meetup_time: meetupAt(3),
    })
    if (sent.error) throw new Error(sent.error.message)
    if (accept) {
      const accepted = await seller.client.rpc('accept_purchase_request', { target_request_id: sent.data.id })
      if (accepted.error) throw new Error(accepted.error.message)
    }
    return sent.data.id
  }

  const send = (m: Member, requestId: number, body: string) =>
    m.client.rpc('send_message', { target_request_id: requestId, message_body: body })

  const countFor = async (requestId: number) =>
    (await service.from('messages').select('id', { count: 'exact', head: true }).eq('request_id', requestId)).count

  beforeAll(async () => {
    service = serviceClient()
    seller = await signedInClient('seller@example.test')
    buyer = await signedInClient('buyer@example.test')
    outsider = await approvedMember()
    const applicant = await createTestApplicant(service)
    extraUserIds.push(applicant.userId)
    pending = { client: applicant.client, userId: applicant.userId }
  })

  afterAll(async () => {
    if (listingIds.length > 0) {
      const { data: requests } = await service.from('purchase_requests').select('id').in('listing_id', listingIds)
      const ids = (requests ?? []).map((row) => row.id)
      if (ids.length > 0) await service.from('messages').delete().in('request_id', ids)
      await service.from('bids').delete().in('listing_id', listingIds)
      await service.from('purchase_requests').delete().in('listing_id', listingIds)
      await service.from('listings').delete().in('id', listingIds)
    }
    for (const id of extraUserIds) await deleteTestUser(service, id)
  })

  it('refuses sending before the seller accepts', async () => {
    const requestId = await newRequest(false)
    for (const who of [buyer, seller]) {
      const result = await send(who, requestId, 'Hello')
      expect(result.error?.message).toMatch(/opens when the seller accepts/i)
    }
    expect(await countFor(requestId)).toBe(0)
  })

  it('lets the buyer and seller chat once accepted, and nobody else read or send', async () => {
    const requestId = await newRequest(true)
    const hi = await send(buyer, requestId, '  Hi! See you at the library?  ')
    expect(hi.error).toBeNull()
    expect(hi.data?.body).toBe('Hi! See you at the library?')
    expect(hi.data?.sender_id).toBe(buyer.userId)
    const reply = await send(seller, requestId, 'Yes, 10 AM.\nI will wear a blue shirt.')
    expect(reply.error).toBeNull()

    for (const who of [buyer, seller]) {
      const { data, error } = await who.client.from('messages').select('body').eq('request_id', requestId).order('id')
      expect(error).toBeNull()
      expect(data?.map((row) => row.body)).toEqual(['Hi! See you at the library?', 'Yes, 10 AM.\nI will wear a blue shirt.'])
    }

    const peek = await outsider.client.from('messages').select('id').eq('request_id', requestId)
    expect(peek.data).toEqual([])
    expect((await send(outsider, requestId, 'Let me in')).error?.code).toBe('42501')
    expect((await pending.client.from('messages').select('id').eq('request_id', requestId)).data ?? []).toEqual([])
    expect((await send(pending, requestId, 'Hi')).error?.code).toBe('42501')
    expect(await countFor(requestId)).toBe(2)
  })

  it('refuses empty and too long messages', async () => {
    const requestId = await newRequest(true)
    expect((await send(buyer, requestId, '')).error?.message).toMatch(/write a message/i)
    expect((await send(buyer, requestId, '   \n  ')).error?.message).toMatch(/write a message/i)
    expect((await send(buyer, requestId, 'x'.repeat(1001))).error?.message).toMatch(/under 1000/i)
    expect((await send(buyer, requestId, 'x'.repeat(1000))).error).toBeNull()
    expect(await countFor(requestId)).toBe(1)
  })

  it('blocks direct writes: no insert, update or delete from clients', async () => {
    const requestId = await newRequest(true)
    const sent = (await send(buyer, requestId, 'Original')).data!
    const insert = await buyer.client.from('messages').insert({ request_id: requestId, sender_id: buyer.userId, body: 'Forged' })
    expect(insert.error).not.toBeNull()
    await buyer.client.from('messages').update({ body: 'Edited' }).eq('id', sent.id)
    await seller.client.from('messages').delete().eq('id', sent.id)
    const { data } = await service.from('messages').select('body').eq('request_id', requestId)
    expect(data).toEqual([{ body: 'Original' }])
  })

  it('marks only the other side’s messages read, and only for the recipient', async () => {
    const requestId = await newRequest(true)
    const fromBuyer = (await send(buyer, requestId, 'Are you there?')).data!
    const fromSeller = (await send(seller, requestId, 'Yes')).data!

    const counts = await seller.client.rpc('unread_message_counts')
    expect(counts.data?.find((row) => row.request_id === requestId)).toMatchObject({ unread: 1, as_buyer: false })

    expect((await outsider.client.rpc('mark_messages_read', { target_request_id: requestId })).error?.code).toBe('42501')
    // The buyer marking read touches the seller's message, never their own.
    expect((await buyer.client.rpc('mark_messages_read', { target_request_id: requestId })).data).toBe(1)
    const readAt = async (id: number) => (await service.from('messages').select('read_at').eq('id', id).single()).data?.read_at
    expect(await readAt(fromBuyer.id)).toBeNull()
    expect(await readAt(fromSeller.id)).not.toBeNull()

    expect((await seller.client.rpc('mark_messages_read', { target_request_id: requestId })).data).toBe(1)
    expect(await readAt(fromBuyer.id)).not.toBeNull()
    const after = await seller.client.rpc('unread_message_counts')
    expect(after.data?.find((row) => row.request_id === requestId)).toBeUndefined()
  })

  it('opens for a winning bid accepted by the seller', async () => {
    const listingId = await newListing()
    await service
      .from('listings')
      .update({ sale_mode: 'bid', starting_bid: 100, bid_ends_at: new Date(Date.now() + 3600 * 1000).toISOString() })
      .eq('id', listingId)
    expect((await buyer.client.rpc('place_bid', { target_listing_id: listingId, bid_amount: 120 })).error).toBeNull()
    // End the auction now (the service role may set the end time).
    await service.from('listings').update({ bid_ends_at: new Date(Date.now() - 1000).toISOString() }).eq('id', listingId)
    const accepted = await seller.client.rpc('accept_winning_bid', { target_listing_id: listingId, place: PLACE, meetup_time: meetupAt(2) })
    expect(accepted.error).toBeNull()
    const requestId = accepted.data!.id
    expect((await send(buyer, requestId, 'I won! When can we meet?')).error).toBeNull()
    expect((await send(seller, requestId, 'Tomorrow works.')).error).toBeNull()
    expect((await send(outsider, requestId, 'Hi')).error?.code).toBe('42501')
  })

  it('keeps the history readable but refuses new messages after the request is completed or cancelled', async () => {
    const done = await newRequest(true)
    expect((await send(buyer, done, 'See you')).error).toBeNull()
    expect((await seller.client.rpc('complete_purchase_request', { target_request_id: done })).error).toBeNull()
    expect((await send(buyer, done, 'Thanks!')).error?.message).toMatch(/read-only/i)
    expect((await buyer.client.from('messages').select('body').eq('request_id', done)).data).toEqual([{ body: 'See you' }])

    const cancelled = await newRequest(true)
    expect((await send(seller, cancelled, 'Hello')).error).toBeNull()
    expect((await buyer.client.rpc('cancel_purchase_request', { target_request_id: cancelled, cancel_reason: 'Changed my mind' })).error).toBeNull()
    expect((await seller.client.rpc('send_message', { target_request_id: cancelled, message_body: 'Why?' })).error?.message).toMatch(/read-only/i)
    expect((await seller.client.from('messages').select('body').eq('request_id', cancelled)).data).toEqual([{ body: 'Hello' }])
  })

  it('allows at most 20 messages a minute per member', async () => {
    // A fresh member, so messages from the tests above do not count.
    const fresh = await approvedMember()
    const listingId = await newListing()
    const sent = await fresh.client.rpc('send_purchase_request', { target_listing_id: listingId, request_note: 'Rate test', place: PLACE, meetup_time: meetupAt(3) })
    const requestId = sent.data!.id
    expect((await seller.client.rpc('accept_purchase_request', { target_request_id: requestId })).error).toBeNull()
    for (let i = 1; i <= 20; i += 1) {
      const result = await send(fresh, requestId, `Message ${i}`)
      expect(result.error).toBeNull()
    }
    const blocked = await send(fresh, requestId, 'One too many')
    expect(blocked.error?.message).toMatch(/too fast/i)
    expect(await countFor(requestId)).toBe(20)
    // The limit is per sender: the seller can still answer.
    expect((await send(seller, requestId, 'Slow down please')).error).toBeNull()
  })
})
