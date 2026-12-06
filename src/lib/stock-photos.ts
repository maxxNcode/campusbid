// The demo listings use licensed stock photos (docs/photo-credits.md). Their
// storage names start with this prefix, so the app can caption them honestly.
// The seed script loads this file too, hence no imports.
export const STOCK_PHOTO_PREFIX = 'demo-stock-'
export const STOCK_CAPTION = "Demo listing. Stock photo, not the seller's item."

export function isStockPhotoPath(path: string | null | undefined): boolean {
  if (!path) return false
  // Offline demo mode keeps its seed photos under demo-seed/.
  if (path.startsWith('demo-seed/')) return true
  return (path.split('/').pop() ?? '').startsWith(STOCK_PHOTO_PREFIX)
}
