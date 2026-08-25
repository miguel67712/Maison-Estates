import { Link } from 'react-router-dom'
import { Award, Building2, Shield, Users } from 'lucide-react'

export default function AboutPage() {
  const team = [
    { name: 'Alexandra Reid',   role: 'CEO & Founder',       initial: 'AR' },
    { name: 'Marcus Chen',      role: 'Head of Operations',  initial: 'MC' },
    { name: 'Isabelle Durant',  role: 'Lead Agent',          initial: 'ID' },
    { name: 'Daniel Okafor',    role: 'Technology Director', initial: 'DO' },
  ]

  const values = [
    { icon: Shield,    title: 'Trust & Transparency', body: 'Every listing is manually verified by our team before going live. We hold ourselves to a higher standard so you can trust what you see.' },
    { icon: Users,     title: 'People First',         body: 'Whether you\'re a first-time buyer or a seasoned investor, our agents give every client the same personal attention.' },
    { icon: Award,     title: 'Excellence',           body: 'We curate only the finest properties. Our editorial standards ensure that Maison represents the best of what is available on the market.' },
    { icon: Building2, title: 'Market Expertise',     body: 'With over a decade of combined experience, our team brings deep local knowledge and global market insight to every transaction.' },
  ]

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-primary py-28 lg:py-36">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute right-0 top-0 h-96 w-96 rounded-full bg-gold/10 blur-3xl" />
          <div className="absolute bottom-0 left-0 h-64 w-64 rounded-full bg-white/5 blur-2xl" />
        </div>
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl text-primary-foreground">
            <p className="text-xs font-semibold uppercase tracking-widest text-gold">About us</p>
            <h1 className="mt-3 font-display text-4xl font-semibold leading-tight text-balance sm:text-5xl lg:text-6xl">
              Real estate, refined.
            </h1>
            <p className="mt-5 text-base text-white/75 leading-relaxed sm:text-lg">
              Maison Estates was founded on the belief that every property transaction should feel as distinguished as the properties themselves. We connect exceptional homes with the people who will love them.
            </p>
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-gold">Our mission</p>
            <h2 className="mt-3 font-display text-3xl font-semibold text-foreground sm:text-4xl">
              Making great homes accessible.
            </h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              We built Maison Estates because we believed the property market deserved a better experience. Too many platforms are cluttered, unverified, and impersonal.
            </p>
            <p className="mt-3 leading-relaxed text-muted-foreground">
              Our platform brings together buyers, sellers, renters and agents in one curated, admin-verified marketplace. Every listing on Maison has been reviewed before it goes live — guaranteeing quality and accuracy for every user.
            </p>
            <div className="mt-8 grid grid-cols-3 gap-6 border-t border-border pt-8">
              {[['2015','Founded'],['10K+','Active listings'],['50+','Cities']].map(([n,l]) => (
                <div key={l}>
                  <p className="font-display text-3xl font-bold text-foreground">{n}</p>
                  <p className="text-sm text-muted-foreground">{l}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {values.map(v => (
              <div key={v.title} className="rounded-xl border border-border bg-card p-5 shadow-card">
                <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
                  <v.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-3 font-display text-base font-semibold text-foreground">{v.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{v.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="border-y border-border bg-secondary/40">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-gold">The team</p>
            <h2 className="mt-3 font-display text-3xl font-semibold text-foreground sm:text-4xl">
              Meet the people behind Maison
            </h2>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {team.map(t => (
              <div key={t.name} className="rounded-xl border border-border bg-card p-6 shadow-card text-center hover:shadow-elegant transition-shadow">
                <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-primary text-xl font-bold text-primary-foreground">
                  {t.initial}
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-foreground">{t.name}</h3>
                <p className="text-sm text-muted-foreground">{t.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-gold">Get started</p>
        <h2 className="mt-3 font-display text-3xl font-semibold text-foreground sm:text-4xl">
          Ready to find your next property?
        </h2>
        <p className="mt-3 text-muted-foreground">Browse verified listings or create an account to start saving and inquiring today.</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link to="/properties"
            className="rounded-lg bg-primary px-8 py-3 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors">
            Browse properties
          </Link>
          <Link to="/signup"
            className="rounded-lg border border-border bg-card px-8 py-3 text-sm font-semibold text-foreground shadow-sm hover:bg-muted transition-colors">
            Create an account
          </Link>
        </div>
      </section>
    </div>
  )
}
