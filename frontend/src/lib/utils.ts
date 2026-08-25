import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...i: ClassValue[]) { return twMerge(clsx(i)) }

export function formatPrice(price: number, kind: 'rent' | 'sale') {
  const f = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
  return kind === 'rent' ? `${f.format(price)}/mo` : f.format(price)
}

export function formatDate(d: string) {
  return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

export function statusClass(s: string): string {
  return ({
    approved: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
    pending: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
    rejected: 'bg-red-50 text-red-700 ring-1 ring-red-200',
    sold: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200',
    rented: 'bg-purple-50 text-purple-700 ring-1 ring-purple-200',
    new: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200',
    in_progress: 'bg-orange-50 text-orange-700 ring-1 ring-orange-200',
    closed: 'bg-slate-50 text-slate-600 ring-1 ring-slate-200',
    cancelled: 'bg-slate-50 text-slate-600 ring-1 ring-slate-200',
    completed: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
    failed: 'bg-red-50 text-red-700 ring-1 ring-red-200',
    refunded: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
  } as Record<string, string>)[s] ?? 'bg-slate-50 text-slate-600 ring-1 ring-slate-200'
}

export function cap(s: string) { return s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ') }
