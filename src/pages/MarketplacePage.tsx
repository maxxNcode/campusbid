import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowsDownUpIcon, BinocularsIcon, PlusIcon, SlidersHorizontalIcon, SquaresFourIcon, XIcon } from '@phosphor-icons/react'

import { supabase } from '../lib/supabase'
import { demo, demoMode } from '../lib/demo'
import { PROGRAMS } from '../lib/programs'
import { isStockPhotoPath } from '../lib/stock-photos'
import { PAGE_SIZE, searchListings, type ListingFilters, type ListingPage } from '../lib/listing-search'
import { fetchCategories, fetchMemberNames, signedPhotoUrls } from '../lib/listings'
import ListingCard, { CategoryGlyph } from '../components/ListingCard'
import { CardGridSkeleton, EmptyState, ErrorNotice, NativeSelect } from '../components/ui'
import { Button } from '../components/ui/button'
import { Checkbox } from '../components/ui/checkbox'
import { Label } from '../components/ui/label'
import { cn } from '@/lib/utils'
import type { Category, Listing } from '../types/database'

type Results = ListingPage & {
  sellerNames: Map<string, string>
  photoUrls: Map<string, string>
}

type LoadState = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; results: Results }

type Sort = 'newest' | 'price-asc' | 'price-desc'
const SORT_LABELS: Record<Sort, string> = {
  newest: 'Newest first',
  'price-asc': 'Price: low to high',
  'price-desc': 'Price: high to low',
}

// The filters live in the address bar, so Back, reload and shared links keep them.
function filtersFromParams(params: URLSearchParams): ListingFilters {
  const category = Number(params.get('category'))
  const page = Number(params.get('page'))
  return {
    keyword: params.get('q') ?? '',
    categoryId: Number.isInteger(category) && category > 0 ? category : null,
    program: params.get('program') || null,
    includeReserved: params.get('reserved') === '1',
    saleMode: params.get('mode') === 'bid' || params.get('mode') === 'fixed' ? (params.get('mode') as 'bid' | 'fixed') : null,
    page: Number.isInteger(page) && page > 0 ? page : 1,
  }
}

function sortFromParams(params: URLSearchParams): Sort {
  const sort = params.get('sort')
  return sort === 'price-asc' || sort === 'price-desc' ? sort : 'newest'
}

function filterKeyJson(filters: ListingFilters) {
  return JSON.stringify(paramsFromFilters(filters, 'newest'))
}

function paramsFromFilters(filters: ListingFilters, sort: Sort): Record<string, string> {
  const params: Record<string, string> = {}
  if (filters.keyword.trim()) params.q = filters.keyword.trim()
  if (filters.categoryId !== null) params.category = String(filters.categoryId)
  if (filters.program) params.program = filters.program
  if (filters.includeReserved) params.reserved = '1'
  if (filters.saleMode) params.mode = filters.saleMode
  if (filters.page > 1) params.page = String(filters.page)
  if (sort !== 'newest') params.sort = sort
  return params
}

// The search returns newest first; price sorting reorders the loaded page.
function sorted(listings: Listing[], sort: Sort): Listing[] {
  if (sort === 'newest') return listings
  const direction = sort === 'price-asc' ? 1 : -1
  return [...listings].sort((a, b) => (Number(a.price) - Number(b.price)) * direction)
}

export default function MarketplacePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = filtersFromParams(searchParams)
  const sort = sortFromParams(searchParams)
  // Sorting only reorders the page, so it does not trigger a new search.
  const filterKey = new URLSearchParams(paramsFromFilters(filters, 'newest')).toString()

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

  function search(next: ListingFilters, nextSort: Sort = sort) {
    if (JSON.stringify(paramsFromFilters(next, 'newest')) !== filterKeyJson(filters)) setState({ kind: 'loading' })
    setSearchParams(paramsFromFilters(next, nextSort))
  }

  function clearFilters() {
    setState({ kind: 'loading' })
    setSearchParams({})
  }

  function goToPage(page: number) {
    setState({ kind: 'loading' })
    setSearchParams(paramsFromFilters({ ...filters, page }, sort))
    window.scrollTo(0, 0)
  }

  const filtering =
    filters.keyword.trim() !== '' || filters.categoryId !== null || filters.program !== null || filters.includeReserved || !!filters.saleMode
  const categoryName = (id: number) => categories.find((category) => category.id === id)?.name ?? ''
  const activeCategory = filters.categoryId === null ? null : categoryName(filters.categoryId)
  const total = state.kind === 'ready' ? state.results.total : null

  return (
    <section>
      {filtering ? (
        <div className="mb-5">
          <h1 className="text-2xl font-bold sm:text-[2rem]">
            {filters.keyword.trim() ? <>Results for “{filters.keyword.trim()}”</> : activeCategory || 'Browse campus gear'}
          </h1>
          <p className="mt-1 text-[15px] text-muted-foreground">Bid on items or buy them at a fixed price, from approved students.</p>
        </div>
      ) : (
        <div className="relative mb-6 overflow-hidden rounded-2xl bg-brand-strong px-5 py-6 text-white sm:px-8 sm:py-8">
          <img
            src="/brand/logo-mark.svg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 -right-12 size-56 opacity-[0.16] brightness-[3] saturate-0 sm:size-72"
          />
          <div className="relative max-w-xl">
            <h1 className="text-[1.65rem] leading-tight font-extrabold sm:text-[2.25rem]">Campus gear, passed on by students who used it.</h1>
            <p className="mt-2 text-[15px] text-white/85">
              Bid or buy at a fixed price, from approved members. You meet on campus, check the item, then pay in person.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button asChild className="h-10 rounded-full bg-white px-5 text-brand-ink hover:bg-cream">
                <Link to="/sell">
                  <PlusIcon /> Sell an item
                </Link>
              </Button>
              {total !== null && (
                <span className="inline-flex items-center gap-2 text-sm text-white/90">
                  <span className="size-2 rounded-full bg-spark" aria-hidden="true" />
                  {total} {total === 1 ? 'item' : 'items'} available now
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      <CategoryRail categories={categories} active={filters.categoryId} onPick={(categoryId) => search({ ...filters, categoryId, page: 1 })} />

      {/* Keyed on the address so Back and Forward show the search that matches the results. */}
      <FilterBar
        key={filterKey}
        filters={filters}
        sort={sort}
        total={total}
        filtering={filtering}
        onSearch={search}
        onClear={clearFilters}
      />

      {state.kind === 'loading' && (
        <div role="status" aria-live="polite">
          <span className="sr-only">Loading listings…</span>
          <CardGridSkeleton />
        </div>
      )}
      {state.kind === 'error' && <ErrorNotice>Could not load listings. Check your connection and reload.</ErrorNotice>}
      {state.kind === 'ready' && (
        <BrowseResults
          results={state.results}
          sort={sort}
          filtering={filtering}
          page={filters.page}
          onPage={goToPage}
          onClear={clearFilters}
        />
      )}
    </section>
  )
}

function CategoryRail({
  categories,
  active,
  onPick,
}: {
  categories: Category[]
  active: number | null
  onPick: (id: number | null) => void
}) {
  const chip = (isActive: boolean) =>
    cn(
      'group flex shrink-0 items-center gap-2.5 rounded-2xl border py-2 pr-4 pl-2 text-sm font-medium transition-[background-color,border-color,box-shadow] outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
      isActive ? 'border-brand bg-brand text-white shadow-lift' : 'bg-card shadow-card hover:border-foreground/25',
    )
  const iconBox = (isActive: boolean) =>
    cn('grid size-8 place-items-center rounded-xl', isActive ? 'bg-white/15 text-white' : 'bg-brand-soft text-brand')
  return (
    <nav aria-label="Categories" className="-mx-4 mb-4 flex gap-2.5 overflow-x-auto px-4 pt-1 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
      <button type="button" className={chip(active === null)} aria-pressed={active === null} onClick={() => onPick(null)}>
        <span className={iconBox(active === null)} aria-hidden="true">
          <SquaresFourIcon className="size-4" />
        </span>
        All items
      </button>
      {categories.map((category) => {
        const isActive = active === category.id
        return (
          <button key={category.id} type="button" className={chip(isActive)} aria-pressed={isActive} onClick={() => onPick(category.id)}>
            <span className={iconBox(isActive)} aria-hidden="true">
              <CategoryGlyph name={category.name} className="size-4" />
            </span>
            {category.name}
          </button>
        )
      })}
    </nav>
  )
}

type FilterBarProps = {
  filters: ListingFilters
  sort: Sort
  total: number | null
  filtering: boolean
  onSearch: (filters: ListingFilters, sort?: Sort) => void
  onClear: () => void
}

// One bar under the categories: program, reserved items and sort apply at once.
// The keyword comes from the search box in the header.
function FilterBar({ filters, sort, total, filtering, onSearch, onClear }: FilterBarProps) {
  const apply = (change: Partial<ListingFilters>) => onSearch({ ...filters, ...change, page: 1 })

  return (
    <div className="surface mb-6 p-3 sm:p-3.5" role="search" aria-label="Filter listings">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <span className="hidden items-center gap-2 text-sm font-semibold lg:flex">
          <SlidersHorizontalIcon className="size-4 text-muted-foreground" aria-hidden="true" /> Filters
        </span>
        <div className="min-w-0 flex-1 basis-56 sm:flex-none">
          <Label htmlFor="browse-program" className="sr-only">
            Program
          </Label>
          <NativeSelect
            id="browse-program"
            className="w-full rounded-full sm:w-64"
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
        <div className="min-w-0 basis-40 sm:flex-none">
          <Label htmlFor="browse-mode" className="sr-only">
            Sale type
          </Label>
          <NativeSelect
            id="browse-mode"
            className="w-full rounded-full sm:w-44"
            value={filters.saleMode ?? ''}
            onChange={(event) => apply({ saleMode: (event.target.value || null) as ListingFilters['saleMode'] })}
          >
            <option value="">Bidding and fixed</option>
            <option value="bid">Bidding only</option>
            <option value="fixed">Fixed price only</option>
          </NativeSelect>
        </div>
        <label
          htmlFor="browse-reserved"
          className="flex h-10 cursor-pointer items-center gap-2 rounded-full border border-input bg-card px-3.5 text-sm shadow-xs hover:border-foreground/30"
        >
          <Checkbox
            id="browse-reserved"
            checked={filters.includeReserved}
            onCheckedChange={(checked) => apply({ includeReserved: checked === true })}
          />
          Show reserved items
        </label>
        <div className="flex items-center gap-2 sm:ml-auto">
          <ArrowsDownUpIcon className="size-4 text-muted-foreground" aria-hidden="true" />
          <Label htmlFor="browse-sort" className="sr-only">
            Sort
          </Label>
          <NativeSelect
            id="browse-sort"
            className="w-auto rounded-full"
            value={sort}
            onChange={(event) => onSearch(filters, event.target.value as Sort)}
          >
            {(Object.keys(SORT_LABELS) as Sort[]).map((value) => (
              <option key={value} value={value}>
                {SORT_LABELS[value]}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>
      {(filtering || total !== null) && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3 text-sm">
          {total !== null && (
            <span className="mr-1 text-muted-foreground" aria-live="polite">
              <strong className="font-semibold text-foreground tabular-nums">{total}</strong> {total === 1 ? 'item' : 'items'}
            </span>
          )}
          {filters.keyword.trim() && (
            <ActiveChip label={`“${filters.keyword.trim()}”`} remove="Remove the search words" onRemove={() => apply({ keyword: '' })} />
          )}
          {filters.program && <ActiveChip label={filters.program} remove="Remove the program filter" onRemove={() => apply({ program: null })} />}
          {filters.includeReserved && (
            <ActiveChip label="Reserved shown" remove="Hide reserved items" onRemove={() => apply({ includeReserved: false })} />
          )}
          {filtering && (
            <Button variant="link" className="h-auto p-0 sm:ml-auto" onClick={onClear}>
              Clear all
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

function ActiveChip({ label, remove, onRemove }: { label: string; remove: string; onRemove: () => void }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-brand-soft py-0.5 pr-0.5 pl-3 font-medium text-brand-ink">
      <span className="truncate">{label}</span>
      <Button variant="ghost" size="icon" className="size-6 rounded-full hover:bg-brand/10" aria-label={remove} onClick={onRemove}>
        <XIcon />
      </Button>
    </span>
  )
}

type BrowseResultsProps = {
  results: Results
  sort: Sort
  filtering: boolean
  page: number
  onPage: (page: number) => void
  onClear: () => void
}

function BrowseResults({ results, sort, filtering, page, onPage, onClear }: BrowseResultsProps) {
  if (results.pastEnd) {
    return (
      <EmptyState title={`There is nothing on page ${page}.`} action={<Button variant="outline" onClick={() => onPage(1)}>Go to the first page</Button>}>
        The listings may have changed since this link was made.
      </EmptyState>
    )
  }
  if (results.total === 0) {
    return filtering ? (
      <EmptyState
        icon={BinocularsIcon}
        title="No listings match your search."
        action={<Button variant="outline" onClick={onClear}>Clear search and filters</Button>}
      >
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
  const shown = sorted(results.listings, sort)

  return (
    <>
      <ul className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5">
        {shown.map((listing, index) => (
          <li
            key={listing.id}
            className="min-w-0 animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-300"
            style={{ animationDelay: `${Math.min(index, 10) * 30}ms` }}
          >
            <ListingCard
              listing={listing}
              sellerName={results.sellerNames.get(listing.seller_id)}
              photoUrl={listing.photo_path ? results.photoUrls.get(listing.photo_path) : undefined}
            />
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <p>
          Showing {first}–{last} of {results.total}
          {sort !== 'newest' && results.pageCount > 1 ? `, ${SORT_LABELS[sort].toLowerCase()} on this page` : ''}.
        </p>
        {results.listings.some((listing) => isStockPhotoPath(listing.photo_path)) && (
          <p>Demo listings use stock photos, not the sellers' items.</p>
        )}
      </div>
      {results.pageCount > 1 && (
        <nav className="mt-6 flex flex-wrap items-center justify-center gap-3" aria-label="Pages">
          <Button variant="outline" className="rounded-full" disabled={page <= 1} onClick={() => onPage(page - 1)}>
            Previous
          </Button>
          <span aria-current="page" className="text-sm">
            Page <strong>{page}</strong> of {results.pageCount}
          </span>
          <Button variant="outline" className="rounded-full" disabled={page >= results.pageCount} onClick={() => onPage(page + 1)}>
            Next
          </Button>
        </nav>
      )}
    </>
  )
}
