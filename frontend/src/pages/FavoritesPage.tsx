import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import api from '@/api/client'
import { PropertyCard } from '@/components/PropertyCard'
import type { Property } from '@/types'

export default function FavoritesPage() {
  const [items, setItems]   = useState<Property[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<Property[]>('/favorites')
      .then(({ data }) => setItems(data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gold">My account</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-foreground sm:text-4xl">Saved Properties</h1>
          <p className="mt-1 text-sm text-muted-foreground">{items.length} saved {items.length === 1 ? 'property' : 'properties'}</p>
        </div>
      </div>

      {loading && (
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-border bg-card shadow-card animate-pulse">
              <div className="aspect-[4/3] rounded-t-xl bg-muted" />
              <div className="p-4 space-y-2">
                <div className="h-5 w-3/4 rounded bg-muted" />
                <div className="h-4 w-1/2 rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && items.length === 0 && (
        <div className="mt-16 flex flex-col items-center text-center">
          <span className="grid h-20 w-20 place-items-center rounded-full bg-muted text-4xl">
            <Heart className="h-9 w-9 text-muted-foreground/40" />
          </span>
          <h2 className="mt-5 font-display text-2xl font-semibold text-foreground">No saved properties</h2>
          <p className="mt-2 text-sm text-muted-foreground">Browse listings and click the heart icon to save properties here.</p>
          <Link to="/properties"
            className="mt-6 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors">
            Browse properties
          </Link>
        </div>
      )}

      {!loading && items.length > 0 && (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(p => <PropertyCard key={p.id} p={p} />)}
        </div>
      )}
    </div>
  )
}
