import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Edit2, Plus, Trash2, CheckCircle, XCircle, Loader2, MessageSquare, CalendarDays, CreditCard } from 'lucide-react'
import api from '@/api/client'
import { useAuth } from '@/context/AuthContext'
import { formatDate, formatPrice, statusClass, cap } from '@/lib/utils'
import type { Property, Inquiry, BookingRequest, Transaction } from '@/types'

type Tab = 'listings' | 'inquiries' | 'bookings' | 'transactions'

export default function DashboardPage() {
  const { user } = useAuth()
  const [tab, setTab]                   = useState<Tab>('listings')
  const [listings,      setListings]    = useState<Property[]>([])
  const [inquiries,     setInquiries]   = useState<Inquiry[]>([])
  const [bookings,      setBookings]    = useState<BookingRequest[]>([])
  const [transactions,  setTransactions]= useState<Transaction[]>([])
  const [loading,       setLoading]     = useState(true)

  const fetchAll = () => {
    setLoading(true)
    const opts = { owner_id: user?.id }
    Promise.all([
      api.get<{ data: Property[] }>(`/properties?owner_id=${user?.id}&limit=50`).then(r => setListings(r.data.data)),
      api.get<Inquiry[]>('/inquiries/received').then(r => setInquiries(r.data)),
      api.get<BookingRequest[]>('/bookings/received').then(r => setBookings(r.data)),
      api.get<Transaction[]>('/transactions/mine').then(r => setTransactions(r.data)),
    ]).catch(() => {}).finally(() => setLoading(false))
  }

  useEffect(() => { fetchAll() }, [])

  const deleteProp = async (id: string) => {
    if (!confirm('Delete this property? This cannot be undone.')) return
    try { await api.delete(`/properties/${id}`); setListings(l => l.filter(p => p.id !== id)); toast.success('Property deleted') }
    catch { toast.error('Failed to delete') }
  }

  const updateInquiry = async (id: string, status: string) => {
    try { await api.patch(`/inquiries/${id}/status`, { status }); fetchAll(); toast.success('Updated') }
    catch { toast.error('Failed to update') }
  }

  const updateBooking = async (id: string, status: string) => {
    try { await api.patch(`/bookings/${id}/status`, { status }); fetchAll(); toast.success('Booking ' + status) }
    catch { toast.error('Failed to update') }
  }

  const tabs: { id: Tab; label: string; icon: React.ReactNode; count: number }[] = [
    { id: 'listings',     label: 'My Listings',   icon: <Edit2 className="h-4 w-4" />,         count: listings.length },
    { id: 'inquiries',    label: 'Inquiries',      icon: <MessageSquare className="h-4 w-4" />, count: inquiries.filter(i => i.status === 'new').length },
    { id: 'bookings',     label: 'Bookings',       icon: <CalendarDays className="h-4 w-4" />,  count: bookings.filter(b => b.status === 'pending').length },
    { id: 'transactions', label: 'Transactions',   icon: <CreditCard className="h-4 w-4" />,    count: transactions.length },
  ]

  const thCls = 'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground'
  const tdCls = 'px-4 py-3 text-sm text-foreground'

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gold">Dashboard</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-foreground">Welcome, {user?.full_name?.split(' ')[0]}</h1>
          <p className="mt-1 text-sm text-muted-foreground capitalize">{user?.role} account</p>
        </div>
        <Link to="/dashboard/new"
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors">
          <Plus className="h-4 w-4" /> List a property
        </Link>
      </div>

      {/* Stats bar */}
      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: 'Total listings',  value: listings.length },
          { label: 'Active',          value: listings.filter(p => p.status === 'approved').length },
          { label: 'Pending review',  value: listings.filter(p => p.status === 'pending').length },
          { label: 'New inquiries',   value: inquiries.filter(i => i.status === 'new').length },
        ].map(s => (
          <div key={s.label} className="rounded-xl border border-border bg-card p-5 shadow-card">
            <p className="text-2xl font-bold text-foreground font-display">{s.value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="mt-8 border-b border-border">
        <nav className="flex gap-1 overflow-x-auto">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                tab === t.id
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
              }`}>
              {t.icon} {t.label}
              {t.count > 0 && (
                <span className={`rounded-full px-1.5 py-0.5 text-xs font-semibold ${tab === t.id ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {/* Listings tab */}
            {tab === 'listings' && (
              listings.length === 0 ? (
                <Empty label="No listings yet" action={<Link to="/dashboard/new" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"><Plus className="h-4 w-4" />List your first property</Link>} />
              ) : (
                <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-card">
                  <table className="min-w-full divide-y divide-border">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className={thCls}>Property</th>
                        <th className={thCls}>Price</th>
                        <th className={thCls}>Status</th>
                        <th className={thCls}>Views</th>
                        <th className={thCls}>Listed</th>
                        <th className={thCls}>Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {listings.map(p => (
                        <tr key={p.id} className="hover:bg-muted/30 transition-colors">
                          <td className={tdCls}>
                            <div className="flex items-center gap-3">
                              <div className="h-10 w-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                                {p.cover_image
                                  ? <img src={p.cover_image} alt="" className="h-full w-full object-cover" />
                                  : <div className="grid h-full place-items-center text-lg opacity-20">🏠</div>
                                }
                              </div>
                              <div>
                                <Link to={`/properties/${p.id}`} className="font-medium text-foreground hover:underline line-clamp-1">{p.title}</Link>
                                <p className="text-xs text-muted-foreground">{p.city}</p>
                              </div>
                            </div>
                          </td>
                          <td className={tdCls}><span className="font-semibold">{formatPrice(Number(p.price), p.listing_kind)}</span></td>
                          <td className={tdCls}><span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass(p.status)}`}>{cap(p.status)}</span></td>
                          <td className={tdCls}>{p.views}</td>
                          <td className={tdCls}>{formatDate(p.created_at)}</td>
                          <td className={tdCls}>
                            <div className="flex items-center gap-2">
                              <Link to={`/dashboard/edit/${p.id}`} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors" title="Edit">
                                <Edit2 className="h-4 w-4" />
                              </Link>
                              <button onClick={() => deleteProp(p.id)} className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors" title="Delete">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {/* Inquiries tab */}
            {tab === 'inquiries' && (
              inquiries.length === 0 ? <Empty label="No inquiries received yet" /> : (
                <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-card">
                  <table className="min-w-full divide-y divide-border">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className={thCls}>From</th>
                        <th className={thCls}>Property</th>
                        <th className={thCls}>Type</th>
                        <th className={thCls}>Status</th>
                        <th className={thCls}>Date</th>
                        <th className={thCls}>Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {inquiries.map(inq => (
                        <tr key={inq.id} className="hover:bg-muted/30 transition-colors">
                          <td className={tdCls}>
                            <p className="font-medium">{inq.sender_name}</p>
                            <p className="text-xs text-muted-foreground">{inq.sender_email}</p>
                          </td>
                          <td className={tdCls}><span className="line-clamp-1">{inq.property_title}</span></td>
                          <td className={tdCls}><span className="capitalize">{inq.inquiry_type}</span></td>
                          <td className={tdCls}><span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass(inq.status)}`}>{cap(inq.status)}</span></td>
                          <td className={tdCls}>{formatDate(inq.created_at)}</td>
                          <td className={tdCls}>
                            {inq.status === 'new' && (
                              <div className="flex gap-1.5">
                                <button onClick={() => updateInquiry(inq.id, 'approved')} className="rounded-md p-1.5 text-emerald-600 hover:bg-emerald-50 transition-colors" title="Approve">
                                  <CheckCircle className="h-4 w-4" />
                                </button>
                                <button onClick={() => updateInquiry(inq.id, 'closed')} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted transition-colors" title="Close">
                                  <XCircle className="h-4 w-4" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {/* Bookings tab */}
            {tab === 'bookings' && (
              bookings.length === 0 ? <Empty label="No booking requests received yet" /> : (
                <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-card">
                  <table className="min-w-full divide-y divide-border">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className={thCls}>Requester</th>
                        <th className={thCls}>Property</th>
                        <th className={thCls}>Type</th>
                        <th className={thCls}>Date</th>
                        <th className={thCls}>Status</th>
                        <th className={thCls}>Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {bookings.map(b => (
                        <tr key={b.id} className="hover:bg-muted/30 transition-colors">
                          <td className={tdCls}>
                            <p className="font-medium">{b.requester_name}</p>
                            <p className="text-xs text-muted-foreground">{b.requester_email}</p>
                          </td>
                          <td className={tdCls}><span className="line-clamp-1">{b.property_title}</span></td>
                          <td className={tdCls}><span className="capitalize">{b.request_type}</span></td>
                          <td className={tdCls}>{b.preferred_date ? formatDate(b.preferred_date) : '—'}</td>
                          <td className={tdCls}><span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass(b.status)}`}>{cap(b.status)}</span></td>
                          <td className={tdCls}>
                            {b.status === 'pending' && (
                              <div className="flex gap-1.5">
                                <button onClick={() => updateBooking(b.id, 'approved')} className="rounded-md p-1.5 text-emerald-600 hover:bg-emerald-50 transition-colors" title="Approve">
                                  <CheckCircle className="h-4 w-4" />
                                </button>
                                <button onClick={() => updateBooking(b.id, 'rejected')} className="rounded-md p-1.5 text-destructive hover:bg-destructive/10 transition-colors" title="Reject">
                                  <XCircle className="h-4 w-4" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {/* Transactions tab */}
            {tab === 'transactions' && (
              transactions.length === 0 ? <Empty label="No transactions yet" /> : (
                <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-card">
                  <table className="min-w-full divide-y divide-border">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className={thCls}>Property</th>
                        <th className={thCls}>Amount</th>
                        <th className={thCls}>Method</th>
                        <th className={thCls}>Status</th>
                        <th className={thCls}>Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {transactions.map(t => (
                        <tr key={t.id} className="hover:bg-muted/30 transition-colors">
                          <td className={tdCls}>{t.property_title}</td>
                          <td className={tdCls}><span className="font-semibold">${Number(t.amount).toLocaleString()}</span></td>
                          <td className={tdCls}>{t.payment_method ?? '—'}</td>
                          <td className={tdCls}><span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass(t.payment_status)}`}>{cap(t.payment_status)}</span></td>
                          <td className={tdCls}>{formatDate(t.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}
          </>
        )}
      </div>
    </div>
  )
}

function Empty({ label, action }: { label: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center py-16 text-center">
      <p className="font-display text-xl text-foreground">{label}</p>
      {action}
    </div>
  )
}
