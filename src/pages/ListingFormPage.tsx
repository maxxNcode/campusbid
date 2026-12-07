import { useEffect, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { CameraIcon, CameraPlusIcon, CheckCircleIcon, CircleIcon, CircleNotchIcon, EyeIcon, FileTextIcon, PencilSimpleIcon, ShieldCheckIcon, TagIcon, UploadSimpleIcon, type Icon } from '@phosphor-icons/react'

import { Link, useNavigate, useParams } from 'react-router'
import { useAuth } from '../lib/auth-context'
import { PROGRAMS } from '../lib/programs'
import {
  CONDITION_LABELS,
  formatPeso,
  PHOTO_ACCEPT,
  listingDraftProblems,
  photoProblem,
  type ItemCondition,
  type ListingDraft,
  type ListingDraftErrors,
} from '../lib/listing-rules'
import {
  ListingNotEditableError,
  createListing,
  fetchCategories,
  fetchListing,
  removeListingPhoto,
  signedPhotoUrls,
  updateListing,
  uploadListingPhoto,
} from '../lib/listings'
import { CategoryGlyph, ConditionChip, SellerChip } from '../components/ListingCard'
import { cn } from '@/lib/utils'
import { ErrorNotice, Field, Loading, NativeSelect, PageHeader } from '../components/ui'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '../components/ui/breadcrumb'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Textarea } from '../components/ui/textarea'
import type { Category, Listing } from '../types/database'
import { DEFAULT_MIN_INCREMENT, isoToManilaLocal } from '../lib/listing-rules'

const EMPTY_DRAFT: ListingDraft = {
  title: '',
  description: '',
  categoryId: '',
  program: '',
  price: '',
  condition: '',
  modelOrEdition: '',
  includedParts: '',
  knownDefects: '',
  saleMode: 'fixed',
  minIncrement: DEFAULT_MIN_INCREMENT,
  bidEndsAt: '',
}

function draftFromListing(listing: Listing): ListingDraft {
  return {
    title: listing.title,
    description: listing.description,
    categoryId: String(listing.category_id),
    program: listing.program,
    price: Number(listing.price).toFixed(2),
    condition: listing.condition,
    modelOrEdition: listing.model_or_edition ?? '',
    includedParts: listing.included_parts ?? '',
    knownDefects: listing.known_defects,
    saleMode: listing.sale_mode,
    minIncrement: String(Number(listing.min_increment)),
    bidEndsAt: listing.bid_ends_at ? isoToManilaLocal(listing.bid_ends_at) : '',
  }
}

type LoadState =
  | { kind: 'loading' }
  | { kind: 'ready'; existing: Listing | null; currentPhotoUrl?: string }
  | { kind: 'blocked'; message: string }

// Create a listing at /sell, or edit an owned active listing at /listings/:id/edit.
export default function ListingFormPage() {
  const { id } = useParams()
  const editingId = id ? Number(id) : null
  const { session, profile } = useAuth()
  const userId = session?.user.id ?? ''
  const navigate = useNavigate()

  const [categories, setCategories] = useState<Category[]>([])
  const [loadState, setLoadState] = useState<LoadState>({ kind: 'loading' })
  const [draft, setDraft] = useState<ListingDraft>(EMPTY_DRAFT)
  const [photo, setPhoto] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [errors, setErrors] = useState<ListingDraftErrors>({})
  const [errorMessage, setErrorMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const loadedCategories = await fetchCategories()
        if (editingId === null) {
          if (!cancelled) {
            setCategories(loadedCategories)
            setLoadState({ kind: 'ready', existing: null })
          }
          return
        }
        const listing = Number.isInteger(editingId) ? await fetchListing(editingId) : null
        if (cancelled) return
        setCategories(loadedCategories)
        if (!listing || listing.seller_id !== userId) {
          setLoadState({ kind: 'blocked', message: 'This listing was not found, or it is not yours to edit.' })
          return
        }
        if (listing.status !== 'active') {
          setLoadState({
            kind: 'blocked',
            message: 'Only available listings can be edited. Reserved, sold and withdrawn listings stay as they are.',
          })
          return
        }
        const urls = listing.photo_path ? await signedPhotoUrls([listing.photo_path]) : new Map<string, string>()
        if (cancelled) return
        setDraft(draftFromListing(listing))
        setLoadState({
          kind: 'ready',
          existing: listing,
          currentPhotoUrl: listing.photo_path ? urls.get(listing.photo_path) : undefined,
        })
      } catch {
        if (!cancelled) setLoadState({ kind: 'blocked', message: 'Could not load the form. Check your connection and reload.' })
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [editingId, userId])

  function update(field: keyof ListingDraft) {
    return (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setDraft((current) => ({ ...current, [field]: event.target.value }))
  }

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    applyPhoto(event.target.files?.[0] ?? null)
  }

  // Used by the file picker and by drag and drop.
  function applyPhoto(file: File | null) {
    const problem = file ? photoProblem(file) : null
    setPhoto(file)
    setErrors((current) => ({ ...current, photo: problem ?? undefined }))
    setPreviewUrl(null)
    // Show the chosen photo before it is uploaded.
    if (file && !problem) {
      const reader = new FileReader()
      reader.onload = () => setPreviewUrl(typeof reader.result === 'string' ? reader.result : null)
      reader.readAsDataURL(file)
    }
  }

  if (loadState.kind === 'loading') return <Loading />
  if (loadState.kind === 'blocked') {
    return (
      <section className="mx-auto max-w-3xl">
        <PageHeader title={editingId === null ? 'Sell an item' : 'Edit listing'} />
        <ErrorNotice>{loadState.message}</ErrorNotice>
        <Button asChild variant="outline" className="mt-4">
          <Link to="/my-listings">Back to My Listings</Link>
        </Button>
      </section>
    )
  }

  const existing = loadState.existing

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage('')
    const found = listingDraftProblems(draft)
    if (photo) {
      const problem = photoProblem(photo)
      if (problem) found.photo = problem
    } else if (!existing) {
      found.photo = 'Add a photo of the item.'
    }
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setErrorMessage('Some details need fixing. Check the highlighted fields.')
      return
    }

    setSaving(true)
    let newPhotoPath: string | null = null
    try {
      if (photo) newPhotoPath = await uploadListingPhoto(userId, photo)
      const saved = existing
        ? await updateListing(existing.id, draft, newPhotoPath ?? existing.photo_path, {
            locked: existing.bid_count > 0,
            sendEndTime: draft.bidEndsAt !== (existing.bid_ends_at ? isoToManilaLocal(existing.bid_ends_at) : ''),
          })
        : await createListing(draft, newPhotoPath as string)
      // The old photo is no longer used once a replacement is saved.
      if (existing?.photo_path && newPhotoPath) await removeListingPhoto(existing.photo_path)
      navigate(`/listings/${saved.id}`, { state: { saved: existing ? 'updated' : 'created' } })
    } catch (error) {
      if (newPhotoPath) await removeListingPhoto(newPhotoPath)
      setSaving(false)
      if (error instanceof ListingNotEditableError) {
        setErrorMessage('This listing is no longer available, so it can no longer be edited.')
      } else if (error && typeof error === 'object' && 'code' in error && error.code === 'P0001' && 'message' in error) {
        setErrorMessage(String(error.message))
      } else if (error instanceof Error && /mime|size|exceeded|too large/i.test(error.message)) {
        setErrorMessage('The photo was refused. Use a JPEG, PNG or WebP image of 5 MB or less.')
      } else {
        setErrorMessage('Saving failed. Your details are still here; check your connection and try again.')
      }
    }
  }

  const fieldId = (field: keyof ListingDraftErrors) => `listing-${field}`
  const bidLocked = (existing?.bid_count ?? 0) > 0
  const categoryName = categories.find((category) => String(category.id) === draft.categoryId)?.name
  const shownPhoto = previewUrl ?? (existing ? loadState.currentPhotoUrl : undefined)
  const checklist: { label: string; done: boolean }[] = [
    { label: 'Photo', done: Boolean(previewUrl || existing) },
    { label: 'Title', done: draft.title.trim().length > 0 },
    { label: 'Category and program', done: Boolean(draft.categoryId && draft.program) },
    { label: 'Price', done: draft.price.trim().length > 0 },
    { label: 'Condition', done: Boolean(draft.condition) },
    { label: 'Known defects', done: draft.knownDefects.trim().length > 0 },
    { label: 'Description', done: draft.description.trim().length > 0 },
  ]
  const doneCount = checklist.filter((item) => item.done).length

  return (
    <section className="mx-auto max-w-6xl">
      {existing && (
        <Breadcrumb className="mb-4">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to="/my-listings">My Listings</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem className="min-w-0">
              <BreadcrumbLink asChild>
                <Link to={`/listings/${existing.id}`} className="truncate">
                  {existing.title}
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Edit</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      )}
      <PageHeader title={existing ? 'Edit listing' : 'Sell an item'} icon={existing ? PencilSimpleIcon : TagIcon}>
        Sell at a fixed price or let members bid, in Philippine pesos. Buyers pay you in person at the handover; CampusBid does not handle payment.
      </PageHeader>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <form onSubmit={handleSubmit} noValidate className="min-w-0 space-y-5">
          <FormSection icon={CameraIcon} title="Photo" hint="One clear photo of the actual item. JPEG, PNG or WebP, up to 5 MB.">
            <Field label={existing ? 'Replace photo (optional)' : 'Item photo'} id={fieldId('photo')} error={errors.photo}>
              {(props) => (
                <label
                  onDragOver={(event) => {
                    event.preventDefault()
                    setDragging(true)
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(event) => {
                    event.preventDefault()
                    setDragging(false)
                    applyPhoto(event.dataTransfer.files?.[0] ?? null)
                  }}
                  className={cn(
                    'group flex cursor-pointer flex-col items-center gap-4 rounded-xl border-2 border-dashed bg-background p-4 text-center transition-colors hover:border-brand hover:bg-brand-soft/40 focus-within:border-brand focus-within:ring-[3px] focus-within:ring-ring/40 sm:flex-row sm:text-left',
                    dragging && 'border-brand bg-brand-soft/60',
                    errors.photo && 'border-destructive/60',
                  )}
                >
                  <input {...props} type="file" accept={PHOTO_ACCEPT} onChange={handlePhotoChange} className="sr-only" />
                  {shownPhoto ? (
                    <img src={shownPhoto} alt="" className="size-24 shrink-0 rounded-lg border object-cover" />
                  ) : (
                    <span className="flex size-24 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                      <CameraPlusIcon className="size-8" aria-hidden="true" />
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="block font-semibold">
                      {photo ? photo.name : existing ? 'Drop a new photo here, or click to choose' : 'Drop a photo here, or click to choose'}
                    </span>
                    <span className="mt-1 block text-sm text-muted-foreground">
                      {previewUrl
                        ? 'New photo, saved when you submit.'
                        : existing
                          ? 'The current photo stays unless you choose another.'
                          : 'Shoot it in good light, on a plain surface.'}
                    </span>
                    <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-sm font-medium group-hover:border-brand">
                      <UploadSimpleIcon className="size-4" aria-hidden="true" />
                      {shownPhoto ? 'Choose a different photo' : 'Choose a photo'}
                    </span>
                  </span>
                </label>
              )}
            </Field>
          </FormSection>

          <FormSection icon={FileTextIcon} title="The item" hint="What it is and who it is useful for. Buyers search these words.">
            <Field label="Title" id={fieldId('title')} error={errors.title}>
              {(props) => (
                <Input
                  {...props}
                  value={draft.title}
                  onChange={update('title')}
                  maxLength={120}
                  placeholder="e.g. Casio fx-991ES Plus scientific calculator"
                />
              )}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Category" id={fieldId('categoryId')} error={errors.categoryId}>
                {(props) => (
                  <NativeSelect {...props} value={draft.categoryId} onChange={update('categoryId')}>
                    <option value="">Choose…</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </Field>
              <Field label="Program it is for" id={fieldId('program')} error={errors.program}>
                {(props) => (
                  <NativeSelect {...props} value={draft.program} onChange={update('program')}>
                    <option value="">Choose…</option>
                    {PROGRAMS.map((program) => (
                      <option key={program} value={program}>
                        {program}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </Field>
            </div>
            <Field label="Model or edition (optional)" id={fieldId('modelOrEdition')} error={errors.modelOrEdition}>
              {(props) => (
                <Input
                  {...props}
                  value={draft.modelOrEdition}
                  onChange={update('modelOrEdition')}
                  maxLength={200}
                  placeholder="e.g. fx-991ES Plus, or 10th edition"
                />
              )}
            </Field>
            <Field
              label="Description"
              id={fieldId('description')}
              hint="How long you used it, why you are selling, anything a buyer should know."
              error={errors.description}
            >
              {(props) => <Textarea {...props} rows={4} value={draft.description} onChange={update('description')} maxLength={2000} />}
            </Field>
          </FormSection>

          <FormSection icon={ShieldCheckIcon} title="Price and condition" hint="Be honest here. Buyers check the item at the meetup before they pay.">
            <fieldset disabled={bidLocked} className="space-y-3">
              <legend className="mb-2 text-sm font-medium">How do you want to sell?</legend>
              <div className="grid gap-2 sm:grid-cols-2" role="radiogroup">
                {([
                  ['fixed', 'Fixed price', 'The first buyer you accept gets it at your price.'],
                  ['bid', 'Bidding', 'Members bid until the end time. You accept the highest bid.'],
                ] as const).map(([mode, label, help]) => (
                  <label
                    key={mode}
                    className={cn(
                      'flex cursor-pointer gap-3 rounded-lg border p-3 text-sm transition-colors',
                      draft.saleMode === mode ? 'border-primary bg-primary/5' : 'hover:bg-muted/50',
                    )}
                  >
                    <input
                      type="radio"
                      name="sale-mode"
                      value={mode}
                      checked={draft.saleMode === mode}
                      onChange={() => setDraft((current) => ({ ...current, saleMode: mode }))}
                      className="mt-0.5 accent-primary"
                    />
                    <span>
                      <span className="block font-medium">{label}</span>
                      <span className="text-muted-foreground">{help}</span>
                    </span>
                  </label>
                ))}
              </div>
              {bidLocked && (
                <p className="text-sm text-muted-foreground">This listing already has bids, so the bidding settings are locked.</p>
              )}
            </fieldset>
            {draft.saleMode === 'bid' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Minimum raise" id={fieldId('minIncrement')} hint="Each new bid must beat the high bid by at least this much." error={errors.minIncrement}>
                  {(props) => (
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-3 z-10 flex items-center text-sm font-semibold text-muted-foreground" aria-hidden="true">
                        ₱
                      </span>
                      <Input {...props} disabled={bidLocked} className="pl-7 tabular-nums" inputMode="decimal" value={draft.minIncrement} onChange={update('minIncrement')} placeholder="10" />
                    </div>
                  )}
                </Field>
                <Field label="Bidding ends" id={fieldId('bidEndsAt')} hint="Manila time. At least 10 minutes and at most 30 days from now." error={errors.bidEndsAt}>
                  {(props) => <Input {...props} disabled={bidLocked} type="datetime-local" value={draft.bidEndsAt} onChange={update('bidEndsAt')} />}
                </Field>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label={draft.saleMode === 'bid' ? 'Starting bid' : 'Price'}
                id={fieldId('price')}
                hint={draft.saleMode === 'bid' ? 'The lowest first bid you will take.' : 'Fixed price, up to two decimal places.'}
                error={errors.price}
              >
                {(props) => (
                  <div className="relative">
                    <span className="pointer-events-none absolute inset-y-0 left-3 z-10 flex items-center text-sm font-semibold text-muted-foreground" aria-hidden="true">
                      ₱
                    </span>
                    <Input {...props} disabled={bidLocked && draft.saleMode === 'bid'} className="pl-7 font-semibold tabular-nums" inputMode="decimal" value={draft.price} onChange={update('price')} placeholder="450.00" />
                  </div>
                )}
              </Field>
              <Field label="Condition" id={fieldId('condition')} error={errors.condition}>
                {(props) => (
                  <NativeSelect {...props} value={draft.condition} onChange={update('condition')}>
                    <option value="">Choose…</option>
                    {Object.entries(CONDITION_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </NativeSelect>
                )}
              </Field>
            </div>
            <Field
              label="Known defects"
              id={fieldId('knownDefects')}
              hint="Required. Scratches, missing pages, weak battery… If you know of none, write “None known”."
              error={errors.knownDefects}
            >
              {(props) => <Textarea {...props} rows={2} value={draft.knownDefects} onChange={update('knownDefects')} maxLength={1000} />}
            </Field>
            <Field label="Included or missing parts (optional)" id={fieldId('includedParts')} error={errors.includedParts}>
              {(props) => (
                <Textarea
                  {...props}
                  rows={2}
                  value={draft.includedParts}
                  onChange={update('includedParts')}
                  maxLength={1000}
                  placeholder="e.g. with cover; manual missing"
                />
              )}
            </Field>
          </FormSection>

          {errorMessage && <ErrorNotice>{errorMessage}</ErrorNotice>}

          <div className="surface flex flex-col-reverse gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="hidden text-sm text-muted-foreground sm:block">
              {existing ? 'Changes show to buyers as soon as you save.' : 'Your listing shows in Browse as soon as you publish.'}
            </p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button asChild variant="outline" size="lg" className="rounded-full">
                <Link to={existing ? `/listings/${existing.id}` : '/'}>Cancel</Link>
              </Button>
              <Button type="submit" size="lg" disabled={saving} className="rounded-full px-6">
                {saving && <CircleNotchIcon className="animate-spin" aria-hidden="true" />}
                {saving ? 'Saving…' : existing ? 'Save changes' : 'Publish listing'}
              </Button>
            </div>
          </div>
        </form>

        <aside className="space-y-4 lg:sticky lg:top-32" aria-label="Listing preview">
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              <EyeIcon className="size-4" aria-hidden="true" />
              How buyers see it in Browse
            </p>
            <div className="surface mx-auto max-w-[300px] overflow-hidden rounded-2xl lg:max-w-none">
              <div className="relative aspect-[4/3] bg-muted">
                {shownPhoto ? (
                  <img src={shownPhoto} alt="" className="size-full object-cover" />
                ) : (
                  <div className="flex size-full flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
                    <CameraPlusIcon className="size-8" aria-hidden="true" />
                    Your photo shows here
                  </div>
                )}
                {draft.condition && (
                  <ConditionChip condition={draft.condition as ItemCondition} className="absolute top-3 left-3" />
                )}
              </div>
              <div className="p-4">
                <p className="text-xl font-bold tabular-nums">
                  {draft.price.trim() && Number.isFinite(Number(draft.price)) ? formatPeso(draft.price) : '₱—'}
                </p>
                <p className={cn('mt-1 line-clamp-2 font-medium break-words', !draft.title.trim() && 'text-muted-foreground')}>
                  {draft.title.trim() || 'Your item title'}
                </p>
                <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-muted-foreground">
                  {categoryName && <CategoryGlyph name={categoryName} className="size-3.5 shrink-0" />}
                  {draft.program || 'Program'}
                </p>
                {profile?.full_name && <SellerChip name={profile.full_name} className="mt-3 border-t pt-3" />}
              </div>
            </div>
          </div>

          <div className="surface p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold">Ready to {existing ? 'save' : 'publish'}</span>
              <span className="text-muted-foreground tabular-nums">
                {doneCount} of {checklist.length}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${(doneCount / checklist.length) * 100}%` }} />
            </div>
            <ul className="mt-3 grid gap-1.5 text-sm">
              {checklist.map((item) => (
                <li key={item.label} className={cn('flex items-center gap-2', item.done ? 'text-foreground' : 'text-muted-foreground')}>
                  {item.done ? (
                    <CheckCircleIcon className="size-4 text-brand" aria-hidden="true" />
                  ) : (
                    <CircleIcon className="size-4" aria-hidden="true" />
                  )}
                  {item.label}
                  <span className="sr-only">{item.done ? ', filled in' : ', not filled in yet'}</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </section>
  )
}

function FormSection({ icon: Icon, title, hint, children }: { icon: Icon; title: string; hint: string; children: ReactNode }) {
  return (
    <fieldset className="surface rounded-2xl p-5 sm:p-6">
      <legend className="sr-only">{title}</legend>
      <div className="mb-5 flex items-start gap-3" aria-hidden="true">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
          <Icon className="size-[18px]" />
        </span>
        <div>
          <h2 className="font-display text-lg font-bold">{title}</h2>
          <p className="text-sm text-muted-foreground">{hint}</p>
        </div>
      </div>
      <div className="grid gap-4">{children}</div>
    </fieldset>
  )
}
