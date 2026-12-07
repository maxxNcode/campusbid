import { useState } from 'react'
import { ImageBrokenIcon } from '@phosphor-icons/react'

import { cn } from '@/lib/utils'

type ListingPhotoProps = {
  url: string | undefined
  title: string
  className?: string
}

// Shows a listing photo, or a plain box when there is no photo or it fails
// to load. Size and aspect ratio come from className.
export default function ListingPhoto({ url, title, className = '' }: ListingPhotoProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  if (!url || failedUrl === url) {
    return (
      <div
        className={cn('flex flex-col items-center justify-center gap-1 bg-muted text-sm text-muted-foreground', className)}
        role="img"
        aria-label={`No photo for ${title}`}
      >
        <ImageBrokenIcon className="size-5" aria-hidden="true" />
        <span>No photo</span>
      </div>
    )
  }
  return (
    <img
      src={url}
      alt={`Photo of ${title}`}
      className={cn('bg-muted object-cover', className)}
      loading="lazy"
      onError={() => setFailedUrl(url)}
    />
  )
}
