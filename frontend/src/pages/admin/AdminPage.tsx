import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { CheckCircle, Loader2, Shield, Trash2, Users, Building2, MessageSquare, Activity, XCircle } from 'lucide-react'
import api from '@/api/client'
import { formatDate, formatPrice, statusClass, cap } from '@/lib/utils'
import type { AdminStats, Property, User } from '@/types'

type Tab = 'overview' | 'listings' | 'users' | 'audit'

interface AuditEntry { id: number; user_id: string; action: string; entity: string; entity_id: string; ip_address: string; detail: string; created_at: string; full_name?: string; email?: string }

export default function AdminPage() {
  const [tab,      setTab]      = useState<Tab>('overview')
  const [stats,    setStats]    = useState<AdminStats | null>(null)
  const [props,    setProps]    = useState<Property[]>([])
  const [users,    setUsers]    = useState<User[]>([])
  const [audit,    setAudit]    = useState<AuditEntry[]>([])
  const [loading,  setLoading]  = useState(true)
  const [filter,   setFilter]   = useState('pending')

  const load = async () => {
    setLoading(true)
    try {
      const [s, p, u, a] = await Promise.all([
        api.get<AdminStats>('/admin/stats').then(r => r.data),
        api.get<{ data: Property[] }>(`/properties?status=${filter}&limit=50`).then(r => r.data.data),
        api.get<User[]>('/admin/users').then(r => r.data),
        api.get<AuditEntry[]>('/admin/audit-log?limit=50').then(r => r.data),
      ])
      setStats(s); setProps(p); setUsers(u); setAudit(a)
    } catch { toast.error('Failed to load admin data') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [filter])

  const setPropStatus = async (id: string, status: string) => {
    try { await api.patch(`/admin/properties/${id}/status`, { status }); load(); toast.success(`Property ${status}`) }
    catch { toast.error('Failed to update') }
  }

  const deleteProp = async (id: string) => {
    if (!confirm('Permanently delete this property?')) return
    try { await api.delete(`/admin/properties/${id}`); load(); toast.success('Deleted') }
    catch { toast.error('Failed to delete') }
  }

  const updateUser = async (id: string, data: object) => {
    try { await api.patch(`/admin/users/${id}`, data); load(); toast.success('User updated') }
    catch { toast.error('Failed to update user') }
  }

  const thCls = 'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground'
  const tdCls = 'px-4 py-3 text-sm text-foreground'

  const tabs = [
    { id: 'overview' as Tab, label: 'Overview',    icon: <Activity className="h-4 w-4" /> },
    { id: 'listings' as Tab, label: 'Listings',    icon: <Building2 className="h-4 w-4" />, badge: stats?.properties.pending },
    { id: 'users'    as Tab, label: 'Users',       icon: <Users className="h-4 w-4" /> },
    { id: 'audit'    as Tab, label: 'Audit Log',   icon: <Shield className="h-4 w-4" /> },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gold">Administration</p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-foreground">Admin Panel</h1>
          <p className="mt-1 text-sm text-muted-foreground">Manage listings, users and platform activity.</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          <Shield className="h-3.5 w-3.5" /> Admin
        </span>
      </div>

      {/* Tabs */}
      <div className="mt-8 border-b border-border">
        <nav className="flex gap-1 overflow-x-auto">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors ${
                tab === t.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border'
              }`}>
              {t.icon} {t.label}
              {!!t.badge && <span className="rounded-full bg-destructive/10 px-1.5 py-0.5 text-xs font-bold text-destructive">{t.badge}</span>}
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
            {/* Overview */}
            {tab === 'overview' && stats && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    { label: 'Total Properties', value: stats.properties.total,      sub: `${stats.properties.pending} pending` },
                    { label: 'Total Users',       value: stats.users.total,           sub: `${stats.users.inactive} inactive` },
                    { label: 'New Inquiries',     value: stats.inquiries.new_count,   sub: `${stats.inquiries.total} total` },
                    { label: 'Pending Bookings',  value: stats.bookings.pending,      sub: `${stats.bookings.total} total` },
                  ].map(s => (
                    <div key={s.label} className="rounded-xl border border-border bg-card p-5 shadow-card">
                      <p className="text-3xl font-bold text-foreground font-display">{s.value}</p>
                      <p className="text-sm font-medium text-foreground mt-0.5">{s.label}</p>
                      <p className="text-xs text-muted-foreground">{s.sub}</p>
                    </div>
                  ))}
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    { label: 'Approved',   value: stats.properties.approved,  cls: 'text-emerald-700 bg-emerald-50' },
                    { label: 'Pending',    value: stats.properties.pending,   cls: 'text-amber-700 bg-amber-50' },
                    { label: 'Rejected',   value: stats.properties.rejected,  cls: 'text-red-700 bg-red-50' },
                    { label: 'Sold/Rented',value: (stats.properties.sold ?? 0) + (stats.properties.rented ?? 0), cls: 'text-blue-700 bg-blue-50' },
                  ].map(s => (
                    <div key={s.label} className={`rounded-xl border border-transparent px-5 py-4 ${s.cls}`}>
                      <p className="text-2xl font-bold font-display">{s.value}</p>
                      <p className="text-sm font-medium">{s.label} listings</p>
                    </div>
                  ))}
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  {[
                    { label: 'Admins',    value: stats.users.admins },
                    { label: 'Agents',    value: stats.users.agents },
                    { label: 'Owners',    value: stats.users.owners },
                    { label: 'Customers', value: stats.users.customers },
                    { label: 'Revenue (completed txns)', value: `$${Number(stats.transactions?.revenue ?? 0).toLocaleString()}` },
                    { label: 'Total transactions',       value: stats.transactions?.total ?? 0 },
                  ].map(s => (
                    <div key={s.label} className="rounded-xl border border-border bg-card p-4 shadow-card">
                      <p className="text-xl font-bold text-foreground font-display">{s.value}</p>
                      <p className="text-xs text-muted-foreground">{s.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Listings management */}
            {tab === 'listings' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  {['pending','approved','rejected','all'].map(s => (
                    <button key={s} onClick={() => setFilter(s)}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${filter === s ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}>
                      {cap(s)}
                    </button>
                  ))}
                </div>
                {props.length === 0 ? (
                  <div className="py-16 text-center text-muted-foreground">No listings found.</div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-card">
                    <table className="min-w-full divide-y divide-border">
                      <thead className="bg-muted/50">
                        <tr>
                          <th className={thCls}>Property</th>
                          <th className={thCls}>Owner</th>
                          <th className={thCls}>Price</th>
                          <th className={thCls}>Status</th>
                          <th className={thCls}>Date</th>
                          <th className={thCls}>Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {props.map(p => (
                          <tr key={p.id} className="hover:bg-muted/30 transition-colors">
                            <td className={tdCls}>
                              <div>
                                <Link to={`/properties/${p.id}`} className="font-medium hover:underline line-clamp-1">{p.title}</Link>
                                <p className="text-xs text-muted-foreground">{p.city} · {cap(p.property_type)}</p>
                              </div>
                            </td>
                            <td className={tdCls}><span className="text-xs">{p.owner_name}</span></td>
                            <td className={tdCls}>{formatPrice(Number(p.price), p.listing_kind)}</td>
                            <td className={tdCls}><span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusClass(p.status)}`}>{cap(p.status)}</span></td>
                            <td className={tdCls}>{formatDate(p.created_at)}</td>
                            <td className={tdCls}>
                              <div className="flex items-center gap-1">
                                {p.status !== 'approved' && (
                                  <button onClick={() => setPropStatus(p.id, 'approved')} title="Approve"
                                    className="rounded-md p-1.5 text-emerald-600 hover:bg-emerald-50 transition-colors">
                                    <CheckCircle className="h-4 w-4" />
                                  </button>
                                )}
                                {p.status !== 'rejected' && (
                                  <button onClick={() => setPropStatus(p.id, 'rejected')} title="Reject"
                                    className="rounded-md p-1.5 text-amber-600 hover:bg-amber-50 transition-colors">
                                    <XCircle className="h-4 w-4" />
                                  </button>
                                )}
                                <button onClick={() => deleteProp(p.id)} title="Delete"
                                  className="rounded-md p-1.5 text-destructive hover:bg-destructive/10 transition-colors">
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Users management */}
            {tab === 'users' && (
              <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-card">
                <table className="min-w-full divide-y divide-border">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className={thCls}>User</th>
                      <th className={thCls}>Role</th>
                      <th className={thCls}>Status</th>
                      <th className={thCls}>Joined</th>
                      <th className={thCls}>Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {users.map(u => (
                      <tr key={u.id} className="hover:bg-muted/30 transition-colors">
                        <td className={tdCls}>
                          <p className="font-medium">{u.full_name}</p>
                          <p className="text-xs text-muted-foreground">{u.email}</p>
                        </td>
                        <td className={tdCls}>
                          <select value={u.role}
                            onChange={e => updateUser(u.id, { role: e.target.value })}
                            className="rounded-md border border-border bg-background px-2 py-1 text-xs focus:border-primary focus:outline-none transition-colors">
                            {['customer','agent','owner','admin'].map(r => <option key={r} value={r}>{cap(r)}</option>)}
                          </select>
                        </td>
                        <td className={tdCls}>
                          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                            {u.is_active ? 'Active' : 'Disabled'}
                          </span>
                        </td>
                        <td className={tdCls}>{formatDate(u.created_at)}</td>
                        <td className={tdCls}>
                          <button onClick={() => updateUser(u.id, { is_active: !u.is_active })}
                            className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${u.is_active ? 'bg-red-50 text-red-700 hover:bg-red-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}>
                            {u.is_active ? 'Disable' : 'Enable'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Audit log */}
            {tab === 'audit' && (
              <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-card">
                <table className="min-w-full divide-y divide-border">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className={thCls}>Action</th>
                      <th className={thCls}>User</th>
                      <th className={thCls}>Entity</th>
                      <th className={thCls}>IP</th>
                      <th className={thCls}>Detail</th>
                      <th className={thCls}>Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border font-mono text-xs">
                    {audit.map(a => (
                      <tr key={a.id} className="hover:bg-muted/30 transition-colors">
                        <td className={`${tdCls} font-semibold`}>{a.action}</td>
                        <td className={tdCls}>{a.full_name ?? a.email ?? '—'}</td>
                        <td className={tdCls}>{a.entity}{a.entity_id ? `:${a.entity_id.slice(0,8)}…` : ''}</td>
                        <td className={tdCls}>{a.ip_address ?? '—'}</td>
                        <td className={tdCls} title={a.detail}><span className="line-clamp-1 max-w-[160px] block">{a.detail ?? '—'}</span></td>
                        <td className={tdCls}>{formatDate(a.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
