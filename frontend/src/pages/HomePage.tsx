import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Building2, Search, ShieldCheck, Sparkles, Star, TrendingUp } from 'lucide-react'
import api from '@/api/client'
import { PropertyCard } from '@/components/PropertyCard'
import type { Paginated, Property } from '@/types'

export default function HomePage() {
  const [featured, setFeatured] = useState<Property[]>([])
  const [q,        setQ]        = useState('')
  const [kind,     setKind]     = useState('any')
  const nav = useNavigate()

  useEffect(() => {
    api.get<Paginated<Property>>('/properties?limit=6&sort=newest')
      .then(({ data }) => setFeatured(data.data))
      .catch(() => {})
  }, [])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const p = new URLSearchParams()
    if (q) p.set('q', q)
    if (kind !== 'any') p.set('listing_kind', kind)
    nav(`/properties?${p.toString()}`)
  }

  return (
    <div>
      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="relative isolate min-h-[600px] overflow-hidden bg-primary">
        {/* Decorative orbs */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -top-40 left-1/2 h-[600px] w-[600px] -translate-x-1/2 rounded-full bg-gold/10 blur-3xl" />
          <div className="absolute bottom-0 right-0 h-80 w-80 rounded-full bg-white/5 blur-2xl" />
          <div className="absolute top-0 left-0 h-64 w-64 rounded-full bg-white/5 blur-2xl" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-28 sm:px-6 sm:py-36 lg:px-8 lg:py-44">
          <div className="max-w-3xl text-primary-foreground">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs uppercase tracking-[0.18em] backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-gold" /> Curated listings
            </span>
            <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.05] text-balance sm:text-5xl lg:text-6xl">
              Find a home you'll love coming back to.
            </h1>
            <p className="mt-5 max-w-xl text-base text-white/80 sm:text-lg">
              Buy, sell or rent premium properties with a marketplace built for owners,
              agents and discerning home seekers.
            </p>
          </div>

          {/* Search bar */}
          <form onSubmit={handleSearch}
            className="mt-10 rounded-2xl border border-white/10 bg-background/95 p-3 shadow-elegant backdrop-blur sm:p-4">
            <div className="grid gap-2 sm:grid-cols-[1fr_180px_auto]">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  value={q} onChange={e => setQ(e.target.value)}
                  placeholder="City, neighborhood or keyword…"
                  className="h-12 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors" />
              </div>
              <select value={kind} onChange={e => setKind(e.target.value)}
                className="h-12 rounded-lg border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors">
                <option value="any">Buy or Rent</option>
                <option value="sale">For Sale</option>
                <option value="rent">For Rent</option>
              </select>
              <button type="submit"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90">
                Search <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>

          {/* Stats */}
          <div className="mt-10 flex flex-wrap gap-6">
            {[['10,000+','Active listings'],['500+','Verified agents'],['50+','Cities covered']].map(([n,l]) => (
              <div key={l} className="text-white/90">
                <span className="font-display text-2xl font-bold text-gold">{n}</span>
                <span className="ml-2 text-sm text-white/60">{l}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Value props ───────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 sm:grid-cols-3">
          {[
            { icon: ShieldCheck, title: 'Verified listings',        body: 'Every listing is reviewed by our team before going live, ensuring quality and accuracy.' },
            { icon: Building2,   title: 'All property types',       body: 'Houses, apartments, villas, studios, commercial spaces and land – all in one place.' },
            { icon: Star,        title: 'Direct to owners & agents',body: 'Inquire, schedule viewings and negotiate directly – no middlemen, no delays.' },
          ].map(f => (
            <div key={f.title} className="rounded-xl border border-border bg-card p-6 shadow-card hover:shadow-elegant transition-shadow">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
                <f.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold text-foreground">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Featured listings ─────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-gold">Featured</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-foreground sm:text-4xl">
              Handpicked properties
            </h2>
          </div>
          <Link to="/properties" className="hidden text-sm font-medium text-foreground hover:underline sm:inline">
            View all →
          </Link>
        </div>

        {featured.length === 0 ? (
          <div className="mt-10 rounded-xl border border-dashed border-border bg-muted/40 p-12 text-center">
            <p className="font-display text-xl text-foreground">No listings yet</p>
            <p className="mt-1 text-sm text-muted-foreground">Be the first to list a property on Maison.</p>
            <Link to="/signup"
              className="mt-4 inline-flex items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90">
              Create an account
            </Link>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map(p => <PropertyCard key={p.id} p={p} />)}
          </div>
        )}
      </section>

      {/* ── Why choose us ─────────────────────────────────── */}
      <section className="border-y border-border bg-secondary/40">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-gold">Why Maison</p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-foreground sm:text-4xl">
                Real estate, refined.
              </h2>
              <p className="mt-4 text-muted-foreground leading-relaxed">
                We built Maison Estates because finding a home — or selling one — should feel as elegant as the homes themselves.
                Every detail matters, from the quality of our listings to the speed of our search.
              </p>
              <ul className="mt-6 space-y-3">
                {['Admin-verified listings before going live','Inquiry tracking with status updates','Secure JWT authentication','Role-based access for customers, agents, owners'].map(item => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                    <span className="mt-0.5 h-4 w-4 shrink-0 rounded-full bg-gold/20 text-gold flex items-center justify-center text-xs">✓</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { icon: TrendingUp, label: 'Properties listed', value: '10K+' },
                { icon: Star,       label: 'Happy clients',     value: '8K+' },
                { icon: Building2,  label: 'Cities served',     value: '50+' },
                { icon: ShieldCheck,label: 'Verified agents',   value: '500+' },
              ].map(s => (
                <div key={s.label} className="rounded-xl border border-border bg-card p-5 shadow-card text-center">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary mx-auto">
                    <s.icon className="h-5 w-5" />
                  </span>
                  <p className="mt-3 font-display text-2xl font-bold text-foreground">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl bg-primary px-10 py-14 sm:px-14">
          <div className="grid items-center gap-6 sm:grid-cols-[1fr_auto]">
            <div className="text-primary-foreground">
              <h3 className="font-display text-3xl font-semibold sm:text-4xl">
                List your property in minutes.
              </h3>
              <p className="mt-2 max-w-xl text-white/75">
                Reach thousands of qualified buyers and renters. No listing fee to start.
              </p>
            </div>
            <Link to="/dashboard/new"
              className="inline-flex items-center gap-2 rounded-lg bg-gold px-8 py-3.5 text-sm font-semibold text-gold-foreground shadow-sm transition-opacity hover:opacity-90 whitespace-nowrap">
              Get started <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
