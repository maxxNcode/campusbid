import { isStockPhotoPath, STOCK_CAPTION } from '../lib/stock-photos'
import { cn } from '@/lib/utils'

// Caption under a demo listing's stock photo.
export default function StockNote({ photoPath, className }: { photoPath: string | null | undefined; className?: string }) {
  if (!isStockPhotoPath(photoPath)) return null
  return <p className={cn('text-sm text-muted-foreground', className)}>{STOCK_CAPTION}</p>
}
