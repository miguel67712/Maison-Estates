import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { SlidersHorizontal, X } from 'lucide-react'
import api from '@/api/client'
import { PropertyCard } from '@/components/PropertyCard'
import type { Paginated, Property } from '@/types'

const TYPES = ['house','apartment','condo','villa','studio','commercial','land']

export default function PropertiesPage() {
  const [params, setParams] = useSearchParams()
  const [items,   setItems]   = useState<Property[]>([])
  const [total,   setTotal]   = useState(0)
  const [loading, setLoading] = useState(true)
  const [page,    setPage]    = useState(1)
  const [mobileFilters, setMobileFilters] = useState(false)

  // Local filter state
  const [local, setLocal] = useState({
    q:             params.get('q') ?? '',
    listing_kind:  params.get('listing_kind') ?? 'any',
    property_type: params.get('property_type') ?? 'any',
    city:          params.get('city') ?? '',
    min_price:     params.get('min_price') ?? '',
    max_price:     params.get('max_price') ?? '',
    bedrooms:      params.get('bedrooms') ?? '',
    sort:          params.get('sort') ?? 'newest',
  })

  const fetchProps = () => {
    setLoading(true)
    const q = new URLSearchParams()
    if (local.q)             q.set('q', local.q)
    if (local.listing_kind !== 'any') q.set('listing_kind', local.listing_kind)
    if (local.property_type !== 'any') q.set('property_type', local.property_type)
    if (local.city)          q.set('city', local.city)
    if (local.min_price)     q.set('min_price', local.min_price)
    if (local.max_price)     q.set('max_price', local.max_price)
    if (local.bedrooms)      q.set('bedrooms', local.bedrooms)
    q.set('sort', local.sort)
    q.set('page', String(page))
    q.set('limit', '12')

    api.get<Paginated<Property>>(`/properties?${q.toString()}`)
      .then(({ data }) => { setItems(data.data); setTotal(data.total) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchProps() }, [page])

  const apply = () => { setPage(1); fetchProps(); setMobileFilters(false) }
  const clear = () => {
    setLocal({ q:'', listing_kind:'any', property_type:'any', city:'', min_price:'', max_price:'', bedrooms:'', sort:'newest' })
    setPage(1)
  }

  const inputCls = 'flex h-9 w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors'
  const labelCls = 'block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1'

  const FiltersPanel = () => (
    <aside className="rounded-xl border border-border bg-card p-5 shadow-card">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-lg font-semibold text-foreground">Filters</h2>
        <button onClick={clear} className="text-xs text-muted-foreground hover:text-foreground transition-colors">Reset all</button>
      </div>
      <div className="space-y-4">
        <div>
          <label className={labelCls}>Keyword</label>
          <input className={inputCls} value={local.q}
            onChange={e => setLocal(l => ({ ...l, q: e.target.value }))} placeholder="Title, city…" />
        </div>
        <div>
          <label className={labelCls}>Listing</label>
          <select className={inputCls} value={local.listing_kind}
            onChange={e => setLocal(l => ({ ...l, listing_kind: e.target.value }))}>
            <option value="any">Any</option>
            <option value="sale">For sale</option>
            <option value="rent">For rent</option>
          </select>
        </div>
        <div>
          <label className={labelCls}>Type</label>
          <select className={inputCls} value={local.property_type}
            onChange={e => setLocal(l => ({ ...l, property_type: e.target.value }))}>
            <option value="any">Any type</option>
            {TYPES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
          </select>
        </div>
        <div>
          <label className={labelCls}>City</label>
          <input className={inputCls} value={local.city}
            onChange={e => setLocal(l => ({ ...l, city: e.target.value }))} placeholder="e.g. New York" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={labelCls}>Min price</label>
            <input className={inputCls} type="number" value={local.min_price}
              onChange={e => setLocal(l => ({ ...l, min_price: e.target.value }))} placeholder="0" />
          </div>
          <div>
            <label className={labelCls}>Max price</label>
            <input className={inputCls} type="number" value={local.max_price}
              onChange={e => setLocal(l => ({ ...l, max_price: e.target.value }))} placeholder="Any" />
          </div>
        </div>
        <div>
          <label className={labelCls}>Min bedrooms</label>
          <input className={inputCls} type="number" min={0} value={local.bedrooms}
            onChange={e => setLocal(l => ({ ...l, bedrooms: e.target.value }))} placeholder="Any" />
        </div>
        <div>
          <label className={labelCls}>Sort by</label>
          <select className={inputCls} value={local.sort}
            onChange={e => setLocal(l => ({ ...l, sort: e.target.value }))}>
            <option value="newest">Newest</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="views">Most viewed</option>
          </select>
        </div>
        <button onClick={apply}
          className="w-full rounded-md bg-primary py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors">
          Apply filters
        </button>
      </div>
    </aside>
  )

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gold">Browse</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-foreground sm:text-4xl">Properties</h1>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setMobileFilters(true)}
            className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors lg:hidden">
            <SlidersHorizontal className="h-4 w-4" /> Filters
          </button>
          <Link to="/dashboard/new"
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors">
            + List property
          </Link>
        </div>
      </div>

      {/* Mobile filters overlay */}
      {mobileFilters && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileFilters(false)} />
          <div className="relative ml-auto h-full w-80 overflow-y-auto bg-background p-4 shadow-xl animate-slide-up">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-foreground">Filters</h2>
              <button onClick={() => setMobileFilters(false)} className="rounded-md p-1 hover:bg-muted">
                <X className="h-5 w-5" />
              </button>
            </div>
            <FiltersPanel />
          </div>
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
        {/* Desktop filters */}
        <div className="hidden lg:block lg:sticky lg:top-20 lg:self-start">
          <FiltersPanel />
        </div>

        {/* Results */}
        <section>
          <p className="text-sm text-muted-foreground">
            {loading ? 'Loading…' : `${total} ${total === 1 ? 'property' : 'properties'} found`}
          </p>

          {!loading && items.length === 0 && (
            <div className="mt-6 rounded-xl border border-dashed border-border p-12 text-center">
              <p className="font-display text-xl text-foreground">No properties match your filters</p>
              <p className="mt-1 text-sm text-muted-foreground">Try widening your search or clearing filters.</p>
              <button onClick={clear} className="mt-4 text-sm font-medium text-primary hover:underline">Clear filters</button>
            </div>
          )}

          {loading ? (
            <div className="mt-4 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="rounded-xl border border-border bg-card shadow-card animate-pulse">
                  <div className="aspect-[4/3] rounded-t-xl bg-muted" />
                  <div className="p-4 space-y-2">
                    <div className="h-5 w-3/4 rounded bg-muted" />
                    <div className="h-4 w-1/2 rounded bg-muted" />
                    <div className="h-5 w-1/3 rounded bg-muted" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {items.map(p => <PropertyCard key={p.id} p={p} />)}
            </div>
          )}

          {/* Pagination */}
          {total > 12 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
                className="rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-40 transition-colors">
                Previous
              </button>
              <span className="text-sm text-muted-foreground">Page {page} of {Math.ceil(total / 12)}</span>
              <button disabled={page >= Math.ceil(total / 12)} onClick={() => setPage(p => p + 1)}
                className="rounded-md border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-40 transition-colors">
                Next
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
