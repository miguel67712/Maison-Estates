import { Link } from 'react-router-dom'
import { Bath, BedDouble, MapPin, Maximize } from 'lucide-react'
import { formatPrice, statusClass, cap } from '@/lib/utils'
import type { Property } from '@/types'

export function PropertyCard({ p }: { p: Property }) {
  return (
    <Link to={`/properties/${p.id}`}
      className="group block overflow-hidden rounded-xl border border-border bg-card shadow-card transition-all duration-300 hover:-translate-y-1 hover:shadow-elegant">
      {/* Image */}
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {p.cover_image ? (
          <img src={p.cover_image} alt={p.title} loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <div className="grid h-full w-full place-items-center bg-gradient-to-br from-primary/5 to-primary/10">
            <span className="text-5xl opacity-20">🏠</span>
          </div>
        )}
        {/* Badges */}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground shadow-sm">
            {p.listing_kind === 'rent' ? 'For Rent' : 'For Sale'}
          </span>
          {(p.status === 'sold' || p.status === 'rented') && (
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass(p.status)}`}>
              {cap(p.status)}
            </span>
          )}
          {p.featured && (
            <span className="rounded-full bg-gold px-2.5 py-0.5 text-xs font-semibold text-gold-foreground shadow-sm">
              Featured
            </span>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="space-y-2 p-4">
        <h3 className="font-display text-lg font-semibold leading-tight line-clamp-1 text-foreground">
          {p.title}
        </h3>
        <p className="flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin className="h-3.5 w-3.5 text-gold shrink-0" />
          <span className="truncate">{p.city}</span>
        </p>
        <div className="flex items-center justify-between pt-1">
          <span className="font-display text-lg font-bold text-foreground">
            {formatPrice(Number(p.price), p.listing_kind)}
          </span>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            {p.bedrooms != null && (
              <span className="inline-flex items-center gap-1"><BedDouble className="h-3.5 w-3.5" />{p.bedrooms}</span>
            )}
            {p.bathrooms != null && (
              <span className="inline-flex items-center gap-1"><Bath className="h-3.5 w-3.5" />{p.bathrooms}</span>
            )}
            {p.area_sqft && (
              <span className="inline-flex items-center gap-1"><Maximize className="h-3.5 w-3.5" />{p.area_sqft}</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}
