// Small shared pieces of the CampusBid look, built on shadcn/ui: wordmark,
// status badges, page headings, loading, empty and error states, form fields.
import { useId, type ReactNode } from 'react'
import { AlertCircleIcon, CheckCircle2Icon, Loader2Icon } from 'lucide-react'
import { LISTING_STATUS_LABELS, type ListingStatus } from '../lib/listing-rules'
import { REQUEST_STATUS_LABELS, type RequestStatus } from '../lib/request-rules'
import { cn } from '@/lib/utils'
import { Alert, AlertDescription } from './ui/alert'
import { Badge } from './ui/badge'
import { Label } from './ui/label'

// A price tag drawn on a square.
export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg className="shrink-0 text-primary" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="8" fill="currentColor" />
      <path
        d="M9 9.5h7.2c.5 0 1 .2 1.4.6l6 6c.8.8.8 2 0 2.8l-5.2 5.2c-.8.8-2 .8-2.8 0l-6-6c-.4-.4-.6-.9-.6-1.4V9.5z"
        fill="none"
        stroke="white"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="12.6" cy="13" r="1.6" fill="white" />
    </svg>
  )
}

export function Wordmark({ by = false, className }: { by?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <BrandMark />
      <span className="leading-none">
        <span className="block text-[1.4rem] font-bold tracking-tight text-primary">campusbid</span>
        {by && <span className="mt-0.5 block text-xs font-normal text-muted-foreground">by Ctrl+Alt Build</span>}
      </span>
    </span>
  )
}

// Status is always written out; the dot only repeats it.
const LISTING_DOTS: Record<ListingStatus, string> = {
  active: 'bg-emerald-600',
  reserved: 'bg-amber-500',
  sold: 'bg-slate-500',
  withdrawn: 'bg-stone-400',
}

const REQUEST_DOTS: Record<RequestStatus, string> = {
  pending: 'bg-amber-500',
  accepted: 'bg-primary',
  declined: 'bg-destructive',
  cancelled: 'bg-stone-400',
  completed: 'bg-emerald-600',
}

function StatusBadge({ dot, children }: { dot: string; children: ReactNode }) {
  return (
    <Badge variant="outline" className="gap-1.5 bg-background font-medium">
      <span className={cn('size-1.5 rounded-full', dot)} aria-hidden="true" />
      {children}
    </Badge>
  )
}

export function ListingStatusBadge({ status }: { status: ListingStatus }) {
  return <StatusBadge dot={LISTING_DOTS[status]}>{LISTING_STATUS_LABELS[status]}</StatusBadge>
}

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  return <StatusBadge dot={REQUEST_DOTS[status]}>{REQUEST_STATUS_LABELS[status]}</StatusBadge>
}

export function PageHeader({ title, children, actions }: { title: ReactNode; children?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end gap-3">
      <div className="mr-auto min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {children && <p className="mt-1 text-muted-foreground">{children}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  )
}

export function Loading({ children = 'Loading…' }: { children?: ReactNode }) {
  return (
    <p className="flex items-center gap-2 py-10 text-muted-foreground" role="status">
      <Loader2Icon className="size-5 animate-spin" aria-hidden="true" />
      {children}
    </p>
  )
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mx-auto max-w-md rounded-lg border border-dashed px-6 py-12 text-center">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children && <p className="mt-2 text-muted-foreground">{children}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  )
}

export function ErrorNotice({ children }: { children: ReactNode }) {
  return (
    <Alert variant="destructive" role="alert" className="mb-4">
      <AlertCircleIcon />
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  )
}

// The result of an action: a green note when it worked, an error when it did not.
export function Outcome({ outcome }: { outcome: { ok: boolean; message: string } }) {
  if (!outcome.ok) return <ErrorNotice>{outcome.message}</ErrorNotice>
  return (
    <Alert role="status" className="mb-4">
      <CheckCircle2Icon />
      <AlertDescription>{outcome.message}</AlertDescription>
    </Alert>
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
      {error && <p id={`${id}-error`} className="text-sm font-medium text-destructive">{error}</p>}
    </div>
  )
}

// A native select styled like shadcn's Input. Native keeps forms simple and
// works the same with screen readers and on phones.
export function NativeSelect({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <select
      className={cn(
        'h-9 w-full min-w-0 rounded-md border border-input bg-background px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

export function initials(name: string | undefined | null) {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}
