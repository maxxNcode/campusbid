import { supabase } from './supabase'
import { demo, demoMode, onDemoDataChange } from './demo'
import type { Message, PurchaseRequest } from '../types/database'

// Buyer-seller chat on a purchase request (scope change of 2026-12-11).
// The database decides who may read and send: see send_message() and the
// messages policy in supabase/migrations/20261211090000_add_request_chat.sql.

export const MAX_MESSAGE_LENGTH = 1000

// Why the send box is closed for this request, or null when sending is allowed.
export function chatClosedReason(request: Pick<PurchaseRequest, 'status' | 'accepted_at'>): string | null {
  switch (request.status) {
    case 'accepted':
      return null
    case 'pending':
      return 'The chat opens when the seller accepts the request.'
    case 'completed':
      return 'The item was handed over, so this chat is read-only now.'
    case 'declined':
      return 'This request was declined, so this chat is read-only.'
    case 'cancelled':
      return 'This request was cancelled, so this chat is read-only.'
  }
}

// A chat exists once the seller has accepted (it may have closed since).
export function chatHasOpened(request: Pick<PurchaseRequest, 'accepted_at'>): boolean {
  return request.accepted_at !== null
}

export async function fetchMessages(requestId: number): Promise<Message[]> {
  if (demoMode) return demo.fetchMessages(requestId)
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('request_id', requestId)
    .order('created_at')
    .order('id')
    .limit(1000)
  if (error) throw error
  return data
}

export async function sendMessage(requestId: number, body: string): Promise<Message> {
  if (demoMode) return demo.sendMessage(requestId, body)
  const { data, error } = await supabase.rpc('send_message', { target_request_id: requestId, message_body: body })
  if (error) throw error
  return data
}

export async function markMessagesRead(requestId: number): Promise<number> {
  const marked = demoMode ? demo.markMessagesRead(requestId) : await rpcMarkRead(requestId)
  if (marked > 0) announceUnreadChange()
  return marked
}

async function rpcMarkRead(requestId: number): Promise<number> {
  const { data, error } = await supabase.rpc('mark_messages_read', { target_request_id: requestId })
  if (error) throw error
  return data
}

export type UnreadCounts = { byRequest: Map<number, number>; asBuyer: number; asSeller: number }

export async function fetchUnreadCounts(): Promise<UnreadCounts> {
  const rows = demoMode ? demo.unreadMessageCounts() : await rpcUnread()
  const counts: UnreadCounts = { byRequest: new Map(), asBuyer: 0, asSeller: 0 }
  for (const row of rows) {
    counts.byRequest.set(row.request_id, row.unread)
    if (row.as_buyer) counts.asBuyer += row.unread
    else counts.asSeller += row.unread
  }
  return counts
}

async function rpcUnread() {
  const { data, error } = await supabase.rpc('unread_message_counts')
  if (error) throw error
  return data
}

// Tells badges on this page to count again (after messages were marked read).
const UNREAD_EVENT = 'campusbid:unread-changed'
function announceUnreadChange() {
  window.dispatchEvent(new Event(UNREAD_EVENT))
}

let channelSeq = 0

// Live updates for one chat. onMessage gets each new row (the caller drops
// ids it already has, so the sender's own message is not shown twice).
// onResync runs whenever the connection (re)opens, so anything sent while it
// was down is fetched again. Returns a function that stops listening.
export function watchChat(requestId: number, onMessage: (message: Message) => void, onResync: () => void): () => void {
  if (demoMode) return onDemoDataChange(onResync)
  channelSeq += 1
  const channel = supabase
    .channel(`chat-${requestId}-${channelSeq}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'messages', filter: `request_id=eq.${requestId}` },
      (payload) => onMessage(payload.new as Message),
    )
    .subscribe((status) => {
      if (status === 'SUBSCRIBED') onResync()
    })
  return () => {
    void supabase.removeChannel(channel)
  }
}

// Calls onChange when any of the member's chats gets a new message or has
// messages marked read, so the unread badges can count again.
export function watchUnread(onChange: () => void): () => void {
  window.addEventListener(UNREAD_EVENT, onChange)
  let stop: () => void
  if (demoMode) {
    stop = onDemoDataChange(onChange)
  } else {
    channelSeq += 1
    const channel = supabase
      .channel(`unread-${channelSeq}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, () => onChange())
      .subscribe()
    stop = () => void supabase.removeChannel(channel)
  }
  return () => {
    window.removeEventListener(UNREAD_EVENT, onChange)
    stop()
  }
}

// Adds rows to a list without repeating ids, oldest first.
export function mergeMessages(current: Message[], incoming: Message[]): Message[] {
  const byId = new Map(current.map((message) => [message.id, message]))
  for (const message of incoming) byId.set(message.id, message)
  return [...byId.values()].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id - b.id)
}
