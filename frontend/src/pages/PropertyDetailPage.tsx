import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Bath, BedDouble, Heart, Mail, MapPin, Maximize, Phone, User as UserIcon, Eye, ArrowLeft, Loader2, CalendarDays } from 'lucide-react'
import api from '@/api/client'
import { useAuth } from '@/context/AuthContext'
import { formatPrice, statusClass, cap, formatDate } from '@/lib/utils'
import type { Property, InquiryType } from '@/types'

export default function PropertyDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const [p,          setP]       = useState<Property | null>(null)
  const [loading,    setLoading] = useState(true)
  const [activeImg,  setActiveImg] = useState(0)
  const [favorited,  setFavorited] = useState(false)
  const [toggling,   setToggling] = useState(false)
  const [sending,    setSending]  = useState(false)
  const [bookDate,   setBookDate] = useState('')
  const [bookMsg,    setBookMsg]  = useState('')
  const [bookType,   setBookType] = useState<'viewing'|'rental'|'purchase'>('viewing')
  const [bookSending, setBookSending] = useState(false)

  const [inq, setInq] = useState({
    sender_name: '', sender_email: '', sender_phone: '',
    message: '', inquiry_type: 'general' as InquiryType,
  })

  useEffect(() => {
    if (!id) return
    setLoading(true)
    api.get<Property>(`/properties/${id}`)
      .then(({ data }) => {
        setP(data)
        setInq(i => ({ ...i, sender_email: i.sender_email || user?.email || '' }))
      })
      .catch(() => toast.error('Property not found'))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => {
    if (!user || !id) return
    api.get<{ favorited: boolean }>(`/favorites/${id}/check`)
      .then(({ data }) => setFavorited(data.favorited))
      .catch(() => {})
  }, [user, id])

  useEffect(() => {
    if (user) setInq(i => ({ ...i, sender_name: i.sender_name || user.full_name || '', sender_email: i.sender_email || user.email || '' }))
  }, [user])

  const toggleFavorite = async () => {
    if (!user) { toast('Sign in to save favorites'); return }
    setToggling(true)
    try {
      const { data } = await api.post<{ favorited: boolean }>(`/favorites/${id}`)
      setFavorited(data.favorited)
      toast.success(data.favorited ? 'Added to favorites' : 'Removed from favorites')
    } catch { toast.error('Failed to update favorites') }
    finally { setToggling(false) }
  }

  const submitInquiry = async (e: React.FormEvent) => {
    e.preventDefault(); if (!p) return
    setSending(true)
    try {
      await api.post('/inquiries', { property_id: p.id, ...inq })
      toast.success('Inquiry sent successfully')
      setInq(i => ({ ...i, message: '' }))
    } catch (err: any) { toast.error(err.response?.data?.error ?? 'Failed to send inquiry') }
    finally { setSending(false) }
  }

  const submitBooking = async (e: React.FormEvent) => {
    e.preventDefault(); if (!p) return
    setBookSending(true)
    try {
      await api.post('/bookings', { property_id: p.id, request_type: bookType, preferred_date: bookDate || undefined, message: bookMsg || undefined })
      toast.success('Booking request submitted')
      setBookDate(''); setBookMsg('')
    } catch (err: any) { toast.error(err.response?.data?.error ?? 'Failed to submit booking') }
    finally { setBookSending(false) }
  }

  if (loading) return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  )
  if (!p) return (
    <div className="mx-auto max-w-3xl px-4 py-20 text-center">
      <h1 className="font-display text-3xl font-semibold text-foreground">Property not found</h1>
      <Link to="/properties" className="mt-4 inline-block text-sm text-primary hover:underline">← Back to listings</Link>
    </div>
  )

  const images = p.images?.length ? p.images.map(i => i.image_url) : []
  const inputCls = 'flex h-9 w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors'
  const labelCls = 'block text-sm font-medium text-foreground mb-1'

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link to="/properties" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowLeft className="h-4 w-4" /> Back to properties
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[2fr_1fr]">
        {/* Left column */}
        <div>
          {/* Gallery */}
          <div className="overflow-hidden rounded-2xl bg-muted shadow-card">
            <div className="aspect-[16/10]">
              {images[activeImg] ? (
                <img src={images[activeImg]} alt={p.title} className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full place-items-center text-5xl opacity-10">🏠</div>
              )}
            </div>
            {images.length > 1 && (
              <div className="grid grid-cols-5 gap-1 p-2">
                {images.slice(0, 10).map((src, i) => (
                  <button key={i} onClick={() => setActiveImg(i)}
                    className={`aspect-square overflow-hidden rounded-md border-2 transition-colors ${i === activeImg ? 'border-gold' : 'border-transparent'}`}>
                    <img src={src} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Title row */}
          <div className="mt-8 flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-primary px-3 py-0.5 text-xs font-semibold text-primary-foreground">
                  {p.listing_kind === 'rent' ? 'For Rent' : 'For Sale'}
                </span>
                <span className="rounded-full border border-border px-3 py-0.5 text-xs font-medium text-foreground capitalize">
                  {p.property_type}
                </span>
                {p.status !== 'approved' && (
                  <span className={`rounded-full px-3 py-0.5 text-xs font-medium ${statusClass(p.status)}`}>
                    {cap(p.status)}
                  </span>
                )}
              </div>
              <h1 className="mt-3 font-display text-3xl font-semibold text-foreground sm:text-4xl">{p.title}</h1>
              <p className="mt-2 flex items-center gap-1.5 text-muted-foreground">
                <MapPin className="h-4 w-4 text-gold" />{p.address}, {p.city}
              </p>
            </div>
            <div className="text-right">
              <div className="font-display text-3xl font-bold text-foreground">
                {formatPrice(Number(p.price), p.listing_kind)}
              </div>
              <button onClick={toggleFavorite} disabled={toggling}
                className={`mt-2 inline-flex items-center gap-2 rounded-md border border-border px-3 py-1.5 text-sm font-medium transition-colors ${favorited ? 'bg-red-50 text-red-600 border-red-200' : 'bg-card text-foreground hover:bg-muted'}`}>
                <Heart className={`h-4 w-4 ${favorited ? 'fill-current' : ''}`} />
                {favorited ? 'Saved' : 'Save'}
              </button>
            </div>
          </div>

          {/* Stats */}
          <div className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-border bg-card p-5 shadow-card sm:grid-cols-4">
            <Stat icon={<BedDouble className="h-4 w-4 text-gold" />} label="Bedrooms"  value={p.bedrooms ?? '—'} />
            <Stat icon={<Bath      className="h-4 w-4 text-gold" />} label="Bathrooms" value={p.bathrooms ?? '—'} />
            <Stat icon={<Maximize  className="h-4 w-4 text-gold" />} label="Area"      value={p.area_sqft ? `${p.area_sqft} sqft` : '—'} />
            <Stat icon={<Eye       className="h-4 w-4 text-gold" />} label="Views"     value={p.views ?? 0} />
          </div>

          {/* Description */}
          <div className="mt-8 rounded-xl border border-border bg-card p-6 shadow-card">
            <h2 className="font-display text-xl font-semibold text-foreground">About this property</h2>
            <p className="mt-3 whitespace-pre-line leading-relaxed text-muted-foreground">{p.description}</p>
          </div>

          {/* Booking request (FR-27) */}
          {user && (
            <form onSubmit={submitBooking} className="mt-6 rounded-xl border border-border bg-card p-6 shadow-card">
              <h2 className="font-display text-xl font-semibold text-foreground">Request a viewing</h2>
              <p className="mt-1 text-sm text-muted-foreground">Schedule a visit or request more information.</p>
              <div className="mt-4 space-y-3">
                <div>
                  <label className={labelCls}>Request type</label>
                  <select className={inputCls} value={bookType} onChange={e => setBookType(e.target.value as any)}>
                    <option value="viewing">Viewing</option>
                    {p.listing_kind === 'rent' && <option value="rental">Rental request</option>}
                    {p.listing_kind === 'sale' && <option value="purchase">Purchase inquiry</option>}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Preferred date (optional)</label>
                  <input type="date" className={inputCls} value={bookDate} onChange={e => setBookDate(e.target.value)} min={new Date().toISOString().split('T')[0]} />
                </div>
                <div>
                  <label className={labelCls}>Message (optional)</label>
                  <textarea className={`${inputCls} min-h-[80px] resize-none`} rows={3} value={bookMsg} onChange={e => setBookMsg(e.target.value)} placeholder="Any additional notes…" />
                </div>
                <button type="submit" disabled={bookSending}
                  className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors">
                  {bookSending && <Loader2 className="h-4 w-4 animate-spin" />}
                  <CalendarDays className="h-4 w-4" /> Submit request
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Right column - sidebar */}
        <aside className="space-y-5 lg:sticky lg:top-20 lg:self-start">
          {/* Listed by */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-card">
            <h3 className="font-display text-lg font-semibold text-foreground">Listed by</h3>
            <div className="mt-4 space-y-2.5 text-sm">
              <p className="font-semibold text-foreground">{p.owner_name ?? p.contact_name ?? 'Owner'}</p>
              {(p.contact_email ?? p.owner_email) && (
                <a href={`mailto:${p.contact_email ?? p.owner_email}`}
                  className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
                  <Mail className="h-4 w-4 text-gold" />{p.contact_email ?? p.owner_email}
                </a>
              )}
              {(p.contact_phone ?? p.owner_phone) && (
                <a href={`tel:${p.contact_phone ?? p.owner_phone}`}
                  className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
                  <Phone className="h-4 w-4 text-gold" />{p.contact_phone ?? p.owner_phone}
                </a>
              )}
              <p className="text-xs text-muted-foreground pt-1">Listed {formatDate(p.created_at)}</p>
            </div>
          </div>

          {/* Inquiry form (FR-20) */}
          <form onSubmit={submitInquiry} className="rounded-xl border border-border bg-card p-6 shadow-card space-y-3">
            <h3 className="font-display text-lg font-semibold text-foreground">Send an inquiry</h3>
            <div>
              <label className={labelCls}>Type</label>
              <select className={inputCls} value={inq.inquiry_type}
                onChange={e => setInq(i => ({ ...i, inquiry_type: e.target.value as InquiryType }))}>
                <option value="general">General question</option>
                <option value="viewing">Request a viewing</option>
                {p.listing_kind === 'rent' && <option value="rental">Rental request</option>}
                {p.listing_kind === 'sale' && <option value="purchase">Purchase inquiry</option>}
              </select>
            </div>
            <div>
              <label className={labelCls}>Your name <span className="text-destructive">*</span></label>
              <input className={inputCls} required value={inq.sender_name}
                onChange={e => setInq(i => ({ ...i, sender_name: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Email <span className="text-destructive">*</span></label>
              <input className={inputCls} type="email" required value={inq.sender_email}
                onChange={e => setInq(i => ({ ...i, sender_email: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Phone (optional)</label>
              <input className={inputCls} value={inq.sender_phone}
                onChange={e => setInq(i => ({ ...i, sender_phone: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Message <span className="text-destructive">*</span></label>
              <textarea className={`${inputCls} min-h-[90px] resize-none`} rows={4} required
                value={inq.message} onChange={e => setInq(i => ({ ...i, message: e.target.value }))}
                placeholder="I'm interested in this property…" />
            </div>
            <button type="submit" disabled={sending}
              className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-primary py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors">
              {sending && <Loader2 className="h-4 w-4 animate-spin" />}
              Send inquiry
            </button>
          </form>
        </aside>
      </div>
    </div>
  )
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: any }) {
  return (
    <div>
      <div className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-muted-foreground">{icon}{label}</div>
      <div className="mt-1 font-display text-xl font-bold text-foreground">{value}</div>
    </div>
  )
}
