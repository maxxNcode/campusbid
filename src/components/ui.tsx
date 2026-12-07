// Small shared pieces of the CampusBid look, built on shadcn/ui: logo,
// status badges, page headings, loading skeletons, empty and error states,
// stat tiles and form fields.
import { useId, type ReactNode } from 'react'
import { AlertCircleIcon, CheckCircle2Icon, InboxIcon, type LucideIcon } from 'lucide-react'
import { LISTING_STATUS_LABELS, type ListingStatus } from '../lib/listing-rules'
import { REQUEST_STATUS_LABELS, type RequestStatus } from '../lib/request-rules'
import { cn } from '@/lib/utils'
import { Alert, AlertDescription } from './ui/alert'
import { Label } from './ui/label'

// The CampusBid mark (brand/logo.svg, copied to public/brand/logo-mark.svg).
export function BrandMark({ size = 38, className }: { size?: number; className?: string }) {
  return (
    <img
      src="/brand/logo-mark.svg"
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      className={cn('shrink-0', className)}
    />
  )
}

export function Wordmark({ by = false, className, light = false }: { by?: boolean; className?: string; light?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      {light ? (
        <span className="flex size-10 items-center justify-center rounded-xl bg-[#fbf9f5]">
          <BrandMark size={30} />
        </span>
      ) : (
        <BrandMark />
      )}
      <span className="leading-none">
        <span className={cn('block font-display text-[1.4rem] font-extrabold tracking-[-0.03em]', light ? 'text-white' : 'text-foreground')}>
          campusbid
        </span>
        {by && (
          <span className={cn('mt-0.5 block text-[11px] font-normal', light ? 'text-white/75' : 'text-muted-foreground')}>
            by Ctrl+Alt Build
          </span>
        )}
      </span>
    </span>
  )
}

// Status is always written out; the dot and tint only repeat it.
const TONES = {
  green: 'border-emerald-200 bg-emerald-50 text-emerald-800 [&>i]:bg-emerald-600',
  amber: 'border-amber-200 bg-amber-50 text-amber-900 [&>i]:bg-amber-500',
  brand: 'border-brand/20 bg-brand-soft text-brand-ink [&>i]:bg-brand',
  red: 'border-red-200 bg-red-50 text-red-800 [&>i]:bg-red-600',
  grey: 'border-stone-200 bg-stone-100 text-stone-700 [&>i]:bg-stone-400',
} as const

const LISTING_TONES: Record<ListingStatus, keyof typeof TONES> = {
  active: 'green',
  reserved: 'amber',
  sold: 'brand',
  withdrawn: 'grey',
}

const REQUEST_TONES: Record<RequestStatus, keyof typeof TONES> = {
  pending: 'amber',
  accepted: 'brand',
  declined: 'red',
  cancelled: 'grey',
  completed: 'green',
}

export function StatusPill({ tone, children, className }: { tone: keyof typeof TONES; children: ReactNode; className?: string }) {
  return (
    <span data-slot="badge"
      className={cn(
        'inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        TONES[tone],
        className,
      )}
    >
      <i className="size-1.5 rounded-full" aria-hidden="true" />
      {children}
    </span>
  )
}

export function ListingStatusBadge({ status, className }: { status: ListingStatus; className?: string }) {
  return (
    <StatusPill tone={LISTING_TONES[status]} className={className}>
      {LISTING_STATUS_LABELS[status]}
    </StatusPill>
  )
}

export function RequestStatusBadge({ status, className }: { status: RequestStatus; className?: string }) {
  return (
    <StatusPill tone={REQUEST_TONES[status]} className={className}>
      {REQUEST_STATUS_LABELS[status]}
    </StatusPill>
  )
}

export function PageHeader({
  title,
  children,
  actions,
  icon: Icon,
}: {
  title: ReactNode
  children?: ReactNode
  actions?: ReactNode
  icon?: LucideIcon
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end gap-4">
      <div className="mr-auto flex min-w-0 items-start gap-3.5">
        {Icon && (
          <span className="mt-0.5 hidden size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand sm:grid" aria-hidden="true">
            <Icon className="size-5" />
          </span>
        )}
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-[-0.02em] sm:text-[1.75rem]">{title}</h1>
          {children && <div className="mt-1 max-w-2xl text-[15px] text-muted-foreground">{children}</div>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}

// A page-level placeholder while data loads: grey blocks in the rough shape
// of the content, with the loading text kept for screen readers.
export function Loading({ children = 'Loading…', variant = 'page' }: { children?: ReactNode; variant?: 'page' | 'list' | 'grid' }) {
  return (
    <div role="status" aria-live="polite" className="py-2">
      <span className="sr-only">{children}</span>
      {variant === 'grid' ? (
        <CardGridSkeleton />
      ) : variant === 'list' ? (
        <div className="grid gap-3" aria-hidden="true">
          {[0, 1, 2].map((key) => (
            <div key={key} className="surface flex items-center gap-4 p-4">
              <div className="skeleton size-16 shrink-0" />
              <div className="grid flex-1 gap-2">
                <div className="skeleton h-4 w-2/3" />
                <div className="skeleton h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4" aria-hidden="true">
          <div className="skeleton h-8 w-64 max-w-full" />
          <div className="skeleton h-4 w-96 max-w-full" />
          <div className="mt-2 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
            <div className="skeleton aspect-[4/3] w-full rounded-2xl" />
            <div className="skeleton h-72 w-full rounded-2xl" />
          </div>
        </div>
      )}
    </div>
  )
}

export function CardGridSkeleton({ count = 10 }: { count?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <li key={index} className="surface overflow-hidden">
          <div className="skeleton aspect-[4/5] w-full rounded-none" />
          <div className="grid gap-2 p-3">
            <div className="skeleton h-4 w-1/2" />
            <div className="skeleton h-3 w-full" />
            <div className="skeleton h-3 w-2/3" />
          </div>
        </li>
      ))}
    </ul>
  )
}

export function EmptyState({
  title,
  children,
  action,
  icon: Icon = InboxIcon,
}: {
  title: string
  children?: ReactNode
  action?: ReactNode
  icon?: LucideIcon
}) {
  return (
    <div className="surface mx-auto flex max-w-xl flex-col items-center px-6 py-12 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-brand-soft text-brand" aria-hidden="true">
        <Icon className="size-6" />
      </span>
      <h2 className="mt-4 text-lg font-semibold">{title}</h2>
      {children && <p className="mt-1.5 max-w-sm text-muted-foreground">{children}</p>}
      {action && <div className="mt-6 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  )
}

export function ErrorNotice({ children }: { children: ReactNode }) {
  return (
    <Alert variant="destructive" role="alert" className="mb-4 border-red-200 bg-red-50">
      <AlertCircleIcon />
      <AlertDescription className="text-red-800">{children}</AlertDescription>
    </Alert>
  )
}

// The result of an action: a green note when it worked, an error when it did not.
export function Outcome({ outcome }: { outcome: { ok: boolean; message: string } }) {
  if (!outcome.ok) return <ErrorNotice>{outcome.message}</ErrorNotice>
  return <SuccessNotice>{outcome.message}</SuccessNotice>
}

export function SuccessNotice({ children }: { children: ReactNode }) {
  return (
    <Alert role="status" className="mb-4 border-emerald-200 bg-emerald-50 text-emerald-900 animate-in fade-in slide-in-from-top-1">
      <CheckCircle2Icon className="text-emerald-700" />
      <AlertDescription className="text-emerald-900">{children}</AlertDescription>
    </Alert>
  )
}

// A number with its label. Only ever fed real counts.
export function StatTile({
  label,
  value,
  icon: Icon,
  tone = 'brand',
  active = false,
  onClick,
}: {
  label: string
  value: number
  icon: LucideIcon
  tone?: 'brand' | 'green' | 'amber' | 'grey'
  active?: boolean
  onClick?: () => void
}) {
  const toneClass = {
    brand: 'bg-brand-soft text-brand',
    green: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    grey: 'bg-stone-100 text-stone-600',
  }[tone]
  const body = (
    <>
      <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', toneClass)} aria-hidden="true">
        <Icon className="size-5" />
      </span>
      <span className="min-w-0 text-left">
        <span className="block text-2xl leading-tight font-bold tabular-nums">{value}</span>
        <span className="block truncate text-sm text-muted-foreground">{label}</span>
      </span>
    </>
  )
  const base = 'surface flex items-center gap-3 p-4'
  if (!onClick) return <div className={base}>{body}</div>
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        base,
        'transition-[box-shadow,border-color,transform] outline-none hover:-translate-y-0.5 hover:shadow-lift focus-visible:ring-[3px] focus-visible:ring-ring/50',
        active && 'border-brand ring-1 ring-brand',
      )}
    >
      {body}
    </button>
  )
}

type ControlProps = { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }

// Label, hint and error wired to the control by id, as shadcn's Field pattern does.
export function Field({
  label,
  hint,
  error,
  children,
  className,
  id: givenId,
}: {
  label: ReactNode
  hint?: ReactNode
  error?: string
  children: (props: ControlProps) => ReactNode
  className?: string
  id?: string
}) {
  const autoId = useId()
  const id = givenId ?? autoId
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  return (
    <div className={cn('grid content-start gap-2', className)}>
      <Label htmlFor={id}>{label}</Label>
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': error ? true : undefined })}
      {hint && <p id={`${id}-hint`} className="text-sm text-muted-foreground">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="flex items-center gap-1.5 text-sm font-medium text-destructive">
          <AlertCircleIcon className="size-3.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  )
}

// A native select styled like shadcn's Input. Native keeps forms simple and
// works the same with screen readers and on phones.
export function NativeSelect({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <select
      className={cn(
        'h-10 w-full min-w-0 rounded-lg border border-input bg-card px-3 text-sm shadow-xs transition-[border-color,box-shadow] outline-none hover:border-foreground/30 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

// Pill tabs with counts, used on My Listings and the request lists.
export const pillTabsList = 'h-auto flex-wrap justify-start gap-1.5 bg-transparent p-0'
export const pillTabsTrigger =
  'h-9 flex-none rounded-full border border-border bg-card px-3.5 text-foreground/75 shadow-xs data-[state=active]:border-foreground data-[state=active]:bg-foreground data-[state=active]:text-background data-[state=active]:shadow-none [&>.count]:rounded-full [&>.count]:bg-muted [&>.count]:px-1.5 [&>.count]:text-xs [&>.count]:text-foreground data-[state=active]:[&>.count]:bg-white/20 data-[state=active]:[&>.count]:text-background'
