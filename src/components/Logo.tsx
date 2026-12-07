import { cn } from '@/lib/utils'

// The CampusBid mark: a price tag whose body reads as a "C", with an orange
// tag hole. Source and palette: campusbid/brand/ (logo.svg, palette.md).
export function LogoMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <svg
      className={cn('shrink-0', className)}
      width={size}
      height={size}
      viewBox="4 4 56 56"
      aria-hidden="true"
      focusable="false"
    >
      <g transform="rotate(-15 32 32)">
        <path
          d="M13 17.5H41.5c1 0 1.9.4 2.6 1L56.4 29.6c1.4 1.3 1.4 3.5 0 4.8L44.1 45.5c-.7.6-1.6 1-2.6 1H13c-2.8 0-5-2.2-5-5v-19c0-2.8 2.2-5 5-5z"
          fill="#0F625D"
        />
        <circle cx="47.5" cy="32" r="3.1" fill="#F07A26" />
        <path d="M32.6 26.4A8.4 8.4 0 1 0 32.6 37.6" fill="none" stroke="#F4EFE6" strokeWidth="5.6" />
      </g>
    </svg>
  )
}

// Mark plus the lowercase "campusbid" wordmark in Plus Jakarta Sans.
export function LogoLockup({ size = 32, className, inverse = false }: { size?: number; className?: string; inverse?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoMark size={size} />
      <span
        className={cn('font-display text-[1.375rem] leading-none font-extrabold tracking-[-0.03em]', inverse ? 'text-[#FBF9F5]' : 'text-[#10201F]')}
      >
        campusbid
      </span>
    </span>
  )
}
