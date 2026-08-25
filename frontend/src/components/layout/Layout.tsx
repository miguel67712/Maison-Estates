import { useState } from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import {
  Building2, Heart, LayoutDashboard, LogOut,
  Menu, Shield, User as UserIcon, X, ChevronDown,
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

/* ── Site Header ──────────────────────────────────────────── */
const NAV = [
  { to: '/',           label: 'Home' },
  { to: '/properties', label: 'Properties' },
  { to: '/properties?listing_kind=rent', label: 'Rent' },
  { to: '/properties?listing_kind=sale', label: 'Buy' },
  { to: '/about',      label: 'About' },
]

export function SiteHeader() {
  const { user, isAdmin, isAgentOrOwner, logout } = useAuth()
  const nav = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [userMenu,   setUserMenu]   = useState(false)

  const doLogout = async () => { await logout(); nav('/') }

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/90 backdrop-blur-md shadow-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">

        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <Building2 className="h-5 w-5" />
          </span>
          <span className="font-display text-xl font-semibold tracking-tight text-foreground">
            Maison<span className="text-gold"> Estates</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-7 md:flex">
          {NAV.map(l => (
            <Link key={l.label} to={l.to}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              {l.label}
            </Link>
          ))}
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-2">
          {user ? (
            <div className="relative">
              <button
                onClick={() => setUserMenu(v => !v)}
                className="flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-muted">
                <div className="grid h-6 w-6 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                  {user.full_name.charAt(0).toUpperCase()}
                </div>
                <span className="hidden max-w-[120px] truncate sm:inline">{user.full_name}</span>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </button>

              {userMenu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setUserMenu(false)} />
                  <div className="absolute right-0 z-20 mt-2 w-56 rounded-xl border border-border bg-card py-1.5 shadow-elegant animate-fade-in">
                    <div className="border-b border-border px-4 pb-3 pt-2">
                      <p className="text-xs text-muted-foreground">Signed in as</p>
                      <p className="truncate text-sm font-semibold text-foreground">{user.full_name}</p>
                      <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                      <span className="mt-1 inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary capitalize">{user.role}</span>
                    </div>
                    <MenuLink to="/favorites" icon={<Heart className="h-4 w-4"/>} label="Saved Properties" close={() => setUserMenu(false)} />
                    {isAgentOrOwner && <MenuLink to="/dashboard" icon={<LayoutDashboard className="h-4 w-4"/>} label="Dashboard" close={() => setUserMenu(false)} />}
                    {isAdmin && <MenuLink to="/admin" icon={<Shield className="h-4 w-4"/>} label="Admin Panel" close={() => setUserMenu(false)} />}
                    <div className="border-t border-border mt-1.5 pt-1.5">
                      <button onClick={() => { setUserMenu(false); doLogout() }}
                        className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-destructive hover:bg-destructive/5 transition-colors">
                        <LogOut className="h-4 w-4" /> Sign out
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className="hidden text-sm font-medium text-muted-foreground hover:text-foreground transition-colors sm:inline">
                Sign in
              </Link>
              <Link to="/signup"
                className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90">
                Get started
              </Link>
            </>
          )}
          <button className="grid h-9 w-9 place-items-center rounded-md text-muted-foreground hover:bg-muted transition-colors md:hidden"
            onClick={() => setMobileOpen(v => !v)}>
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile nav */}
      {mobileOpen && (
        <div className="border-t border-border/60 bg-background md:hidden animate-slide-up">
          <nav className="mx-auto max-w-7xl flex flex-col gap-1 px-4 py-3">
            {NAV.map(l => (
              <Link key={l.label} to={l.to} onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors">
                {l.label}
              </Link>
            ))}
            {!user && (
              <Link to="/login" onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors">
                Sign in
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  )
}

function MenuLink({ to, icon, label, close }: { to: string; icon: React.ReactNode; label: string; close: () => void }) {
  return (
    <Link to={to} onClick={close}
      className="flex items-center gap-2.5 px-4 py-2 text-sm text-foreground hover:bg-muted transition-colors">
      {icon} {label}
    </Link>
  )
}

/* ── Site Footer ──────────────────────────────────────────── */
export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 bg-primary text-primary-foreground">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-white/10">
                <Building2 className="h-5 w-5 text-gold" />
              </span>
              <span className="font-display text-xl font-semibold">
                Maison<span className="text-gold"> Estates</span>
              </span>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-primary-foreground/70">
              A modern marketplace for buying, selling and renting exceptional properties.
              Connecting owners, agents and home seekers with confidence.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-widest text-gold">Explore</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-primary-foreground/70">
              {[['All Properties','/properties'],['For Rent','/properties?listing_kind=rent'],['For Sale','/properties?listing_kind=sale'],['About Us','/about']].map(([l,h]) => (
                <li key={l}><Link to={h} className="hover:text-primary-foreground transition-colors">{l}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-widest text-gold">Account</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-primary-foreground/70">
              {[['Sign In','/login'],['Create Account','/signup'],['List a Property','/dashboard/new'],['Saved Properties','/favorites']].map(([l,h]) => (
                <li key={l}><Link to={h} className="hover:text-primary-foreground transition-colors">{l}</Link></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-12 border-t border-white/10 pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-primary-foreground/40">
          <p>© {new Date().getFullYear()} Maison Estates. All rights reserved.</p>
          <p>React · TypeScript · Tailwind CSS · Node.js · Express · MySQL</p>
        </div>
      </div>
    </footer>
  )
}

/* ── Root Layout ──────────────────────────────────────────── */
export function RootLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="flex-1"><Outlet /></main>
      <SiteFooter />
    </div>
  )
}
