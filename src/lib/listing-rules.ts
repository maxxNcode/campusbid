// Listing labels, limits and form checks shared by the screens and the
// tests. Nothing here talks to Supabase.
// The tests load this file too, hence the .ts extension on imports.
import type { Database } from '../types/database.ts'

export type ItemCondition = Database['public']['Enums']['item_condition']
export type ListingStatus = Database['public']['Enums']['listing_status']
export type SaleMode = Database['public']['Enums']['sale_mode']

export const DEFAULT_MIN_INCREMENT = '10'

// datetime-local text (Manila wall time) to an ISO timestamp, and back.
export function manilaLocalToIso(local: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return null
  const date = new Date(local + ':00+08:00')
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

export function isoToManilaLocal(iso: string): string {
  const shifted = new Date(new Date(iso).getTime() + 8 * 3600 * 1000)
  return shifted.toISOString().slice(0, 16)
}

// "2h 15m", "3d 4h", "12m", "40s" until the given time; null once it has passed.
export function timeLeft(iso: string, now: number = Date.now()): string | null {
  const ms = new Date(iso).getTime() - now
  if (ms <= 0) return null
  const minutes = Math.floor(ms / 60000)
  if (minutes < 1) return `${Math.ceil(ms / 1000)}s`
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)
  if (days > 0) return `${days}d ${hours}h`
  if (hours > 0) return `${hours}h ${minutes % 60}m`
  return `${minutes}m`
}

// The lowest bid the database will take next.
export function minimumNextBid(listing: { bid_count: number; starting_bid: number | null; current_bid: number | null; min_increment: number }): number {
  if (listing.bid_count === 0 || listing.current_bid === null) return Number(listing.starting_bid ?? 0)
  return Math.round((Number(listing.current_bid) + Number(listing.min_increment)) * 100) / 100
}

export function biddingEnded(listing: { sale_mode: SaleMode; bid_ends_at: string | null }, now: number = Date.now()): boolean {
  return listing.sale_mode === 'bid' && listing.bid_ends_at !== null && new Date(listing.bid_ends_at).getTime() <= now
}

// Bidder names are shortened in bid history: "Maria Santos" -> "Maria S."
export function shortName(full: string | undefined): string {
  if (!full) return 'Member'
  const parts = full.trim().split(/\s+/)
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0]
}

export const CONDITION_LABELS: Record<ItemCondition, string> = {
  new: 'New',
  like_new: 'Like new',
  good: 'Good',
  fair: 'Fair',
  poor: 'Poor',
}

// Listing status names shown to people. "active" is shown as "Available".
export const LISTING_STATUS_LABELS: Record<ListingStatus, string> = {
  active: 'Available',
  reserved: 'Reserved',
  sold: 'Sold',
  withdrawn: 'Withdrawn',
}

// The same limit and types are set on the Storage bucket, which enforces them.
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024
export const PHOTO_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}
export const PHOTO_ACCEPT = Object.keys(PHOTO_EXTENSIONS).join(',')

export function photoProblem(file: { type: string; size: number }): string | null {
  if (!(file.type in PHOTO_EXTENSIONS)) return 'Choose a JPEG, PNG or WebP image.'
  if (file.size > MAX_PHOTO_BYTES) return 'The photo must be 5 MB or smaller.'
  if (file.size === 0) return 'This file is empty.'
  return null
}

// Generated storage name: <user id>/<random uuid>.<ext>. The bucket policy
// refuses any other shape, so the uploader's own file name is never used.
export function generatedPhotoPath(userId: string, mimeType: string): string {
  return `${userId}/${crypto.randomUUID()}.${PHOTO_EXTENSIONS[mimeType]}`
}

// Prices are kept as text with at most two decimals and passed to Postgres
// numeric(10,2) unchanged; the app never does arithmetic on them.
const PRICE_PATTERN = /^\d{1,8}(\.\d{1,2})?$/

export function priceProblem(text: string): string | null {
  const trimmed = text.trim()
  if (!PRICE_PATTERN.test(trimmed)) return 'Enter a price in pesos, for example 450 or 450.50.'
  if (/^0+(\.0+)?$/.test(trimmed)) return 'The price must be more than ₱0.'
  return null
}

const pesoFormat = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' })

export function formatPeso(price: number | string): string {
  return pesoFormat.format(Number(price))
}

export type ListingDraft = {
  title: string
  description: string
  categoryId: string
  program: string
  price: string
  condition: string
  modelOrEdition: string
  includedParts: string
  knownDefects: string
  // 'fixed' or 'bid'. In bid mode the price field holds the starting bid.
  saleMode: SaleMode
  minIncrement: string
  // datetime-local text in Manila time, e.g. 2026-12-08T18:00
  bidEndsAt: string
}

export type ListingDraftErrors = Partial<Record<keyof ListingDraft | 'photo', string>>

export function listingDraftProblems(draft: ListingDraft): ListingDraftErrors {
  const errors: ListingDraftErrors = {}
  const title = draft.title.trim()
  if (title.length < 3 || title.length > 120) errors.title = 'Enter a title of 3 to 120 characters.'
  const description = draft.description.trim()
  if (description.length < 10 || description.length > 2000) {
    errors.description = 'Describe the item in 10 to 2000 characters.'
  }
  if (!draft.categoryId) errors.categoryId = 'Choose a category.'
  if (!draft.program) errors.program = 'Choose the program this item is for.'
  const priceError = priceProblem(draft.price)
  if (priceError) errors.price = priceError
  if (!(draft.condition in CONDITION_LABELS)) errors.condition = 'Choose the condition.'
  const defects = draft.knownDefects.trim()
  if (defects.length < 2 || defects.length > 1000) {
    errors.knownDefects = 'Describe any defects, or write "None known".'
  }
  if (draft.modelOrEdition.trim().length > 200) errors.modelOrEdition = 'Keep this under 200 characters.'
  if (draft.includedParts.trim().length > 1000) errors.includedParts = 'Keep this under 1000 characters.'
  if (draft.saleMode === 'bid') {
    if (errors.price) errors.price = errors.price.replace('a price', 'a starting bid').replace('The price', 'The starting bid')
    const incrementError = priceProblem(draft.minIncrement)
    if (incrementError) errors.minIncrement = 'Enter the minimum raise in pesos, for example 10.'
    const endIso = manilaLocalToIso(draft.bidEndsAt)
    if (!endIso) errors.bidEndsAt = 'Choose when bidding ends.'
  }
  return errors
}
