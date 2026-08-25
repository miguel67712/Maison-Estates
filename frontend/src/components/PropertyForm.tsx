import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { X, Upload, Loader2 } from 'lucide-react'
import api from '@/api/client'
import type { Property, PropertyImage } from '@/types'

const TYPES = ['house','apartment','condo','villa','studio','commercial','land'] as const

interface Form {
  title: string; description: string; price: string
  listing_kind: 'sale' | 'rent'; property_type: string
  bedrooms: string; bathrooms: string; area_sqft: string
  city: string; address: string
  contact_name: string; contact_email: string; contact_phone: string
}

const empty: Form = {
  title:'', description:'', price:'', listing_kind:'sale', property_type:'house',
  bedrooms:'0', bathrooms:'0', area_sqft:'', city:'', address:'',
  contact_name:'', contact_email:'', contact_phone:'',
}

export function PropertyForm({ propertyId }: { propertyId?: string }) {
  const nav = useNavigate()
  const [form, setForm]           = useState<Form>(empty)
  const [files, setFiles]         = useState<File[]>([])
  const [existing, setExisting]   = useState<PropertyImage[]>([])
  const [saving, setSaving]       = useState(false)
  const [previews, setPreviews]   = useState<string[]>([])

  const set = (k: keyof Form, v: string) => setForm(f => ({ ...f, [k]: v }))

  useEffect(() => {
    if (!propertyId) return
    api.get<Property>(`/properties/${propertyId}`).then(({ data }) => {
      setForm({
        title: data.title, description: data.description, price: String(data.price),
        listing_kind: data.listing_kind, property_type: data.property_type,
        bedrooms: String(data.bedrooms ?? 0), bathrooms: String(data.bathrooms ?? 0),
        area_sqft: data.area_sqft ? String(data.area_sqft) : '',
        city: data.city, address: data.address,
        contact_name: data.contact_name ?? '', contact_email: data.contact_email ?? '',
        contact_phone: data.contact_phone ?? '',
      })
      setExisting(data.images ?? [])
    }).catch(() => toast.error('Failed to load property'))
  }, [propertyId])

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? [])
    setFiles(selected)
    setPreviews(selected.map(f => URL.createObjectURL(f)))
  }

  const removeExisting = async (imgId: string) => {
    try {
      await api.delete(`/properties/${propertyId}/images/${imgId}`)
      setExisting(ex => ex.filter(i => i.id !== imgId))
      toast.success('Image removed')
    } catch { toast.error('Failed to remove image') }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        title: form.title, description: form.description, price: Number(form.price),
        listing_kind: form.listing_kind, property_type: form.property_type,
        bedrooms: Number(form.bedrooms), bathrooms: Number(form.bathrooms),
        area_sqft: form.area_sqft ? Number(form.area_sqft) : undefined,
        city: form.city, address: form.address,
        contact_name: form.contact_name || undefined,
        contact_email: form.contact_email || undefined,
        contact_phone: form.contact_phone || undefined,
      }

      let propId = propertyId
      if (propertyId) {
        await api.patch(`/properties/${propertyId}`, payload)
      } else {
        const { data } = await api.post<{ id: string }>('/properties', payload)
        propId = data.id
      }

      // Upload images
      if (files.length && propId) {
        const fd = new FormData()
        files.forEach(f => fd.append('images', f))
        await api.post(`/properties/${propId}/images`, fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
      }

      toast.success(propertyId ? 'Property updated' : 'Property submitted for review')
      nav('/dashboard')
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? 'Something went wrong')
    } finally { setSaving(false) }
  }

  const inputCls = 'flex h-10 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50 transition-colors'
  const labelCls = 'block text-sm font-medium text-foreground mb-1.5'

  return (
    <form onSubmit={submit} className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-gold">
          {propertyId ? 'Edit listing' : 'New listing'}
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-foreground">
          {propertyId ? 'Edit property' : 'Add a new property'}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {propertyId ? 'Changes will be reviewed before going live.' : 'New listings are reviewed by an admin before going live.'}
        </p>
      </div>

      <div className="space-y-6 rounded-xl border border-border bg-card p-6 shadow-card">
        {/* Basic info */}
        <div>
          <label className={labelCls}>Title <span className="text-destructive">*</span></label>
          <input className={inputCls} required value={form.title} onChange={e => set('title', e.target.value)} placeholder="e.g. Luxury 3-Bedroom Villa in Manhattan" />
        </div>
        <div>
          <label className={labelCls}>Description <span className="text-destructive">*</span></label>
          <textarea className={`${inputCls} min-h-[120px] resize-y`} required rows={5}
            value={form.description} onChange={e => set('description', e.target.value)}
            placeholder="Describe the property in detail…" />
        </div>

        {/* Price & listing */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Price (USD) <span className="text-destructive">*</span></label>
            <input className={inputCls} type="number" min={0} required
              value={form.price} onChange={e => set('price', e.target.value)} placeholder="0" />
          </div>
          <div>
            <label className={labelCls}>Listing type</label>
            <select className={inputCls} value={form.listing_kind} onChange={e => set('listing_kind', e.target.value as any)}>
              <option value="sale">For Sale</option>
              <option value="rent">For Rent</option>
            </select>
          </div>
          <div>
            <label className={labelCls}>Property type</label>
            <select className={inputCls} value={form.property_type} onChange={e => set('property_type', e.target.value)}>
              {TYPES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className={labelCls}>Beds</label>
              <input className={inputCls} type="number" min={0} value={form.bedrooms} onChange={e => set('bedrooms', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Baths</label>
              <input className={inputCls} type="number" min={0} value={form.bathrooms} onChange={e => set('bathrooms', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>SqFt</label>
              <input className={inputCls} type="number" min={0} value={form.area_sqft} onChange={e => set('area_sqft', e.target.value)} />
            </div>
          </div>
        </div>

        {/* Location */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls}>City <span className="text-destructive">*</span></label>
            <input className={inputCls} required value={form.city} onChange={e => set('city', e.target.value)} placeholder="e.g. New York" />
          </div>
          <div>
            <label className={labelCls}>Address <span className="text-destructive">*</span></label>
            <input className={inputCls} required value={form.address} onChange={e => set('address', e.target.value)} placeholder="Full address" />
          </div>
        </div>

        {/* Contact */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className={labelCls}>Contact name</label>
            <input className={inputCls} value={form.contact_name} onChange={e => set('contact_name', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Contact email</label>
            <input className={inputCls} type="email" value={form.contact_email} onChange={e => set('contact_email', e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Contact phone</label>
            <input className={inputCls} value={form.contact_phone} onChange={e => set('contact_phone', e.target.value)} />
          </div>
        </div>

        {/* Existing images */}
        {existing.length > 0 && (
          <div>
            <label className={labelCls}>Current images</label>
            <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-6">
              {existing.map(img => (
                <div key={img.id} className="group relative aspect-square overflow-hidden rounded-lg border border-border">
                  <img src={img.image_url} alt="" className="h-full w-full object-cover" />
                  <button type="button" onClick={() => removeExisting(img.id)}
                    className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity">
                    <X className="h-5 w-5 text-white" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Upload */}
        <div>
          <label className={labelCls}>Upload images</label>
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-border bg-muted/40 p-6 text-center transition-colors hover:border-primary hover:bg-primary/5">
            <Upload className="h-8 w-8 text-muted-foreground mb-2" />
            <span className="text-sm font-medium text-foreground">Click to upload images</span>
            <span className="text-xs text-muted-foreground mt-1">PNG, JPG, WebP up to 5MB each</span>
            <input type="file" multiple accept="image/*" className="sr-only" onChange={handleFiles} />
          </label>
          {previews.length > 0 && (
            <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6">
              {previews.map((src, i) => (
                <div key={i} className="aspect-square overflow-hidden rounded-lg border border-border">
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 flex items-center gap-3">
        <button type="submit" disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-50">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {saving ? 'Saving…' : propertyId ? 'Save changes' : 'Submit listing'}
        </button>
        <button type="button" onClick={() => nav('/dashboard')}
          className="rounded-lg border border-border px-6 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted">
          Cancel
        </button>
      </div>
    </form>
  )
}
