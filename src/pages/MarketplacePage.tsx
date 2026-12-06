import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { XIcon } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { demo, demoMode } from '../lib/demo'
import { PROGRAMS } from '../lib/programs'
import { isStockPhotoPath } from '../lib/stock-photos'
import { PAGE_SIZE, searchListings, type ListingFilters, type ListingPage } from '../lib/listing-search'
import { fetchCategories, fetchMemberNames, signedPhotoUrls } from '../lib/listings'
import ListingCard from '../components/ListingCard'
import { EmptyState, ErrorNotice, Loading, NativeSelect } from '../components/ui'
import { Button } from '../components/ui/button'
import { Checkbox } from '../components/ui/checkbox'
import { Label } from '../components/ui/label'
import { cn } from '@/lib/utils'
import type { Category } from '../types/database'

type Results = ListingPage & {
  sellerNames: Map<string, string>
  photoUrls: Map<string, string>
}

type LoadState = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; results: Results }

// The filters live in the address bar, so Back, reload and shared links keep them.
function filtersFromParams(params: URLSearchParams): ListingFilters {
  const category = Number(params.get('category'))
  const page = Number(params.get('page'))
  return {
    keyword: params.get('q') ?? '',
    categoryId: Number.isInteger(category) && category > 0 ? category : null,
    program: params.get('program') || null,
    includeReserved: params.get('reserved') === '1',
    page: Number.isInteger(page) && page > 0 ? page : 1,
  }
}

function paramsFromFilters(filters: ListingFilters): Record<string, string> {
  const params: Record<string, string> = {}
  if (filters.keyword.trim()) params.q = filters.keyword.trim()
  if (filters.categoryId !== null) params.category = String(filters.categoryId)
  if (filters.program) params.program = filters.program
  if (filters.includeReserved) params.reserved = '1'
  if (filters.page > 1) params.page = String(filters.page)
  return params
}

export default function MarketplacePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = filtersFromParams(searchParams)
  const filterKey = searchParams.toString()

  const [categories, setCategories] = useState<Category[]>([])
  const [state, setState] = useState<LoadState>({ kind: 'loading' })

  useEffect(() => {
    fetchCategories().then(setCategories, () => setCategories([]))
  }, [])

  useEffect(() => {
    let cancelled = false
    const current = filtersFromParams(new URLSearchParams(filterKey))
    async function load() {
      try {
        const page = demoMode ? demo.searchListings(current) : await searchListings(supabase, current)
        const photoPaths = page.listings.flatMap((listing) => (listing.photo_path ? [listing.photo_path] : []))
        const [sellerNames, photoUrls] = await Promise.all([
          fetchMemberNames(page.listings.map((listing) => listing.seller_id)),
          signedPhotoUrls(photoPaths),
        ])
        if (!cancelled) setState({ kind: 'ready', results: { ...page, sellerNames, photoUrls } })
      } catch {
        if (!cancelled) setState({ kind: 'error' })
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [filterKey])

  function search(next: ListingFilters) {
    setState({ kind: 'loading' })
    setSearchParams(paramsFromFilters(next))
  }

  function clearFilters() {
    setState({ kind: 'loading' })
    setSearchParams({})
  }

  function goToPage(page: number) {
    search({ ...filters, page })
    window.scrollTo(0, 0)
  }

  const filtering =
    filters.keyword.trim() !== '' || filters.categoryId !== null || filters.program !== null || filters.includeReserved
  const categoryName = (id: number) => categories.find((category) => category.id === id)?.name ?? ''

  const activeCategory = filters.categoryId === null ? null : categoryName(filters.categoryId)

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-end gap-x-4 gap-y-1">
        <h1 className="mr-auto text-2xl font-semibold tracking-tight">{activeCategory || 'Latest listings'}</h1>
        <p className="text-sm text-muted-foreground">Fixed prices in pesos. You pay in person at the meetup.</p>
      </div>

      {/* Keyed on the address so Back and Forward show the search that matches the results. */}
      <FilterBar
        key={filterKey}
        filters={filters}
        categories={categories}
        filtering={filtering}
        onSearch={search}
        onClear={clearFilters}
      />

      {state.kind === 'loading' && <Loading>Loading listings…</Loading>}
      {state.kind === 'error' && <ErrorNotice>Could not load listings. Check your connection and reload.</ErrorNotice>}
      {state.kind === 'ready' && (
        <BrowseResults results={state.results} filtering={filtering} page={filters.page} onPage={goToPage} onClear={clearFilters} />
      )}
    </section>
  )
}

type FilterBarProps = {
  filters: ListingFilters
  categories: Category[]
  filtering: boolean
  onSearch: (filters: ListingFilters) => void
  onClear: () => void
}

// Vinted-style: category chips, then a row of rounded filters that apply at once.
// The keyword comes from the search box in the header.
function FilterBar({ filters, categories, filtering, onSearch, onClear }: FilterBarProps) {
  const apply = (change: Partial<ListingFilters>) => onSearch({ ...filters, ...change, page: 1 })
  const chip = (active: boolean) =>
    cn(
      'shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
      active ? 'border-foreground bg-foreground text-background' : 'bg-background hover:bg-muted',
    )

  return (
    <div className="mb-6 space-y-3" role="search" aria-label="Filter listings">
      <nav aria-label="Categories" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        <button type="button" className={chip(filters.categoryId === null)} aria-pressed={filters.categoryId === null} onClick={() => apply({ categoryId: null })}>
          All categories
        </button>
        {categories.map((category) => (
          <button
            key={category.id}
            type="button"
            className={chip(filters.categoryId === category.id)}
            aria-pressed={filters.categoryId === category.id}
            onClick={() => apply({ categoryId: category.id })}
          >
            {category.name}
          </button>
        ))}
      </nav>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="flex items-center gap-2">
          <Label htmlFor="browse-program" className="sr-only">
            Program
          </Label>
          <NativeSelect
            id="browse-program"
            className="h-9 w-auto max-w-full rounded-full"
            value={filters.program ?? ''}
            onChange={(event) => apply({ program: event.target.value || null })}
          >
            <option value="">All programs</option>
            {PROGRAMS.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </NativeSelect>
        </div>
        <div className="flex items-center gap-2">
          <Checkbox
            id="browse-reserved"
            checked={filters.includeReserved}
            onCheckedChange={(checked) => apply({ includeReserved: checked === true })}
          />
          <Label htmlFor="browse-reserved" className="font-normal">
            Also show reserved items
          </Label>
        </div>
        {filters.keyword.trim() && (
          <span className="inline-flex items-center gap-1 rounded-full bg-muted py-1 pr-1 pl-3 text-sm">
            Words: “{filters.keyword.trim()}”
            <Button variant="ghost" size="icon" className="size-6 rounded-full" aria-label="Remove the search words" onClick={() => apply({ keyword: '' })}>
              <XIcon />
            </Button>
          </span>
        )}
        {filtering && (
          <Button variant="link" className="h-auto p-0 sm:ml-auto" onClick={onClear}>
            Clear search and filters
          </Button>
        )}
      </div>
    </div>
  )
}

type BrowseResultsProps = {
  results: Results
  filtering: boolean
  page: number
  onPage: (page: number) => void
  onClear: () => void
}

function BrowseResults({ results, filtering, page, onPage, onClear }: BrowseResultsProps) {
  if (results.pastEnd) {
    return (
      <EmptyState title={`There is nothing on page ${page}.`} action={<Button variant="outline" onClick={() => onPage(1)}>Go to the first page</Button>}>
        The listings may have changed since this link was made.
      </EmptyState>
    )
  }
  if (results.total === 0) {
    return filtering ? (
      <EmptyState title="No listings match your search." action={<Button variant="outline" onClick={onClear}>Clear search and filters</Button>}>
        Try a shorter keyword, another category, or include reserved items.
      </EmptyState>
    ) : (
      <EmptyState
        title="No listings are available yet."
        action={
          <Button asChild>
            <Link to="/sell">Sell an item</Link>
          </Button>
        }
      >
        When approved students post items for sale, they show up here.
      </EmptyState>
    )
  }

  const first = (page - 1) * PAGE_SIZE + 1
  const last = first + results.listings.length - 1

  return (
    <>
      <p className="mb-4 text-sm text-muted-foreground" aria-live="polite">
        Showing {first}–{last} of {results.total} {results.total === 1 ? 'listing' : 'listings'}, newest first.
      </p>
      <ul className="mb-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {results.listings.map((listing) => (
          <li key={listing.id} className="min-w-0">
            <ListingCard
              listing={listing}
              sellerName={results.sellerNames.get(listing.seller_id)}
              photoUrl={listing.photo_path ? results.photoUrls.get(listing.photo_path) : undefined}
            />
          </li>
        ))}
      </ul>
      {results.listings.some((listing) => isStockPhotoPath(listing.photo_path)) && (
        <p className="-mt-4 mb-6 text-sm text-muted-foreground">Demo listings use stock photos, not the sellers' items.</p>
      )}
      {results.pageCount > 1 && (
        <nav className="flex flex-wrap items-center justify-center gap-3" aria-label="Pages">
          <Button variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>
            Previous
          </Button>
          <span aria-current="page" className="text-sm">
            Page <strong>{page}</strong> of {results.pageCount}
          </span>
          <Button variant="outline" disabled={page >= results.pageCount} onClick={() => onPage(page + 1)}>
            Next
          </Button>
        </nav>
      )}
    </>
  )
}
