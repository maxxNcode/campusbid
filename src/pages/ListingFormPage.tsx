import { useEffect, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { ImagePlusIcon, Loader2Icon } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAuth } from '../lib/auth-context'
import { PROGRAMS } from '../lib/programs'
import {
  CONDITION_LABELS,
  PHOTO_ACCEPT,
  listingDraftProblems,
  photoProblem,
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
import ListingPhoto from '../components/ListingPhoto'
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
  const { session } = useAuth()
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
    const file = event.target.files?.[0] ?? null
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
        ? await updateListing(existing.id, draft, newPhotoPath ?? existing.photo_path)
        : await createListing(draft, newPhotoPath as string)
      // The old photo is no longer used once a replacement is saved.
      if (existing?.photo_path && newPhotoPath) await removeListingPhoto(existing.photo_path)
      navigate(`/listings/${saved.id}`, { state: { saved: existing ? 'updated' : 'created' } })
    } catch (error) {
      if (newPhotoPath) await removeListingPhoto(newPhotoPath)
      setSaving(false)
      if (error instanceof ListingNotEditableError) {
        setErrorMessage('This listing is no longer available, so it can no longer be edited.')
      } else if (error instanceof Error && /mime|size|exceeded|too large/i.test(error.message)) {
        setErrorMessage('The photo was refused. Use a JPEG, PNG or WebP image of 5 MB or less.')
      } else {
        setErrorMessage('Saving failed. Your details are still here; check your connection and try again.')
      }
    }
  }

  const fieldId = (field: keyof ListingDraftErrors) => `listing-${field}`

  return (
    <section className="mx-auto max-w-3xl">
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
      <PageHeader title={existing ? 'Edit listing' : 'Sell an item'}>
        Fixed price in Philippine pesos. Buyers pay you in person at the handover; CampusBid does not handle payment.
      </PageHeader>

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <FormSection title="Photo" hint="One clear photo of the actual item. JPEG, PNG or WebP, up to 5 MB.">
          <div className="grid items-start gap-4 sm:grid-cols-[220px_minmax(0,1fr)]">
            <div className="w-full max-w-[220px]">
              {previewUrl ? (
                <img src={previewUrl} alt="Preview of the new photo" className="aspect-[4/5] w-full rounded-md border object-cover" />
              ) : existing ? (
                <ListingPhoto url={loadState.currentPhotoUrl} title={existing.title} className="aspect-[4/5] w-full rounded-md border" />
              ) : (
                <div
                  className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed bg-muted/50 text-sm text-muted-foreground"
                  aria-hidden="true"
                >
                  <ImagePlusIcon className="size-8" />
                  No photo chosen yet
                </div>
              )}
              <p className="mt-1.5 text-sm text-muted-foreground">
                {previewUrl ? 'New photo, saved when you submit.' : existing ? 'Current photo.' : 'The preview shows here.'}
              </p>
            </div>
            <Field label={existing ? 'Replace photo (optional)' : 'Choose a photo'} id={fieldId('photo')} error={errors.photo}>
              {(props) => (
                <Input
                  {...props}
                  type="file"
                  accept={PHOTO_ACCEPT}
                  onChange={handlePhotoChange}
                  className="h-auto cursor-pointer py-2 file:mr-3 file:rounded-md file:bg-secondary file:px-3 file:py-1"
                />
              )}
            </Field>
          </div>
        </FormSection>

        <FormSection title="The item" hint="What it is and who it is useful for. Buyers search these words.">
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

        <FormSection title="Price and condition" hint="Be honest here. Buyers check the item at the meetup before they pay.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Price" id={fieldId('price')} hint="Fixed price, up to two decimal places." error={errors.price}>
              {(props) => (
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground" aria-hidden="true">
                    ₱
                  </span>
                  <Input {...props} className="pl-7" inputMode="decimal" value={draft.price} onChange={update('price')} placeholder="450.00" />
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

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button asChild variant="outline" size="lg">
            <Link to={existing ? `/listings/${existing.id}` : '/'}>Cancel</Link>
          </Button>
          <Button type="submit" size="lg" disabled={saving}>
            {saving && <Loader2Icon className="animate-spin" aria-hidden="true" />}
            {saving ? 'Saving…' : existing ? 'Save changes' : 'Publish listing'}
          </Button>
        </div>
      </form>
    </section>
  )
}

function FormSection({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <fieldset className="rounded-xl border bg-card p-5 shadow-sm sm:p-6">
      <legend className="sr-only">{title}</legend>
      <h2 className="text-lg font-semibold" aria-hidden="true">
        {title}
      </h2>
      <p className="mt-0.5 mb-5 text-sm text-muted-foreground">{hint}</p>
      <div className="grid gap-4">{children}</div>
    </fieldset>
  )
}
