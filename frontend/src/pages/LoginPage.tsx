import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import api from '@/api/client'

const inputCls = 'flex h-10 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors'
const labelCls = 'block text-sm font-medium text-foreground mb-1.5'

function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-[80vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-border bg-card p-8 shadow-elegant">
        <h1 className="font-display text-3xl font-semibold text-foreground">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  )
}

/* ── Login ───────────────────────────────────────────────── */
export default function LoginPage() {
  const { login } = useAuth()
  const nav = useNavigate()
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading]   = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await login(email, password)
      toast.success('Welcome back')
      nav('/')
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? 'Invalid email or password')
    } finally { setLoading(false) }
  }

  return (
    <AuthCard title="Welcome back" subtitle="Sign in to manage listings, favorites and inquiries.">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelCls}>Email</label>
          <input className={inputCls} type="email" required autoComplete="email"
            value={email} onChange={e => setEmail(e.target.value)} />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-sm font-medium text-foreground">Password</label>
            <Link to="/forgot-password" className="text-xs text-primary hover:underline">Forgot password?</Link>
          </div>
          <input className={inputCls} type="password" required autoComplete="current-password"
            value={password} onChange={e => setPassword(e.target.value)} />
        </div>
        <button type="submit" disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50 transition-colors">
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Sign in
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        New here?{' '}
        <Link to="/signup" className="font-medium text-foreground hover:underline">Create an account</Link>
      </p>
    </AuthCard>
  )
}

/* ── Signup ──────────────────────────────────────────────── */
export function SignupPage() {
  const { register } = useAuth()
  const nav = useNavigate()
  const [form, setForm] = useState({ full_name:'', email:'', password:'', phone:'', role:'customer' })
  const [loading, setLoading] = useState(false)
  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await register(form)
      toast.success('Account created! Welcome to Maison Estates.')
      nav('/')
    } catch (err: any) {
      toast.error(err.response?.data?.error ?? 'Failed to create account')
    } finally { setLoading(false) }
  }

  return (
    <AuthCard title="Create your account" subtitle="Browse, save and list properties on Maison.">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelCls}>Full name</label>
          <input className={inputCls} required value={form.full_name} onChange={e => set('full_name', e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Email</label>
          <input className={inputCls} type="email" required autoComplete="email"
            value={form.email} onChange={e => set('email', e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Phone (optional)</label>
          <input className={inputCls} value={form.phone} onChange={e => set('phone', e.target.value)} />
        </div>
        <div>
          <label className={labelCls}>Password</label>
          <input className={inputCls} type="password" required minLength={8} autoComplete="new-password"
            value={form.password} onChange={e => set('password', e.target.value)}
            placeholder="Minimum 8 characters" />
        </div>
        <div>
          <label className={labelCls}>I am</label>
          <select className={inputCls} value={form.role} onChange={e => set('role', e.target.value)}>
            <option value="customer">Looking for a property</option>
            <option value="owner">A property owner</option>
            <option value="agent">A real estate agent</option>
          </select>
        </div>
        <button type="submit" disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50 transition-colors">
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Create account
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-foreground hover:underline">Sign in</Link>
      </p>
    </AuthCard>
  )
}

/* ── Forgot Password ─────────────────────────────────────── */
export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.post('/auth/forgot-password', { email })
      setSent(true)
    } catch { toast.error('Something went wrong. Please try again.') }
    finally { setLoading(false) }
  }

  return (
    <AuthCard title="Reset your password" subtitle="Enter your email and we'll send a reset link.">
      {sent ? (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-700">
          If that email is registered, a reset link has been sent. Check your inbox.
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className={labelCls}>Email address</label>
            <input className={inputCls} type="email" required
              value={email} onChange={e => setEmail(e.target.value)} />
          </div>
          <button type="submit" disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50 transition-colors">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Send reset link
          </button>
        </form>
      )}
      <p className="mt-6 text-center text-sm text-muted-foreground">
        <Link to="/login" className="font-medium text-foreground hover:underline">Back to sign in</Link>
      </p>
    </AuthCard>
  )
}

/* ── Reset Password ──────────────────────────────────────── */
export function ResetPasswordPage() {
  const nav = useNavigate()
  const token = new URLSearchParams(window.location.search).get('token') ?? ''
  const [password, setPassword] = useState('')
  const [confirm,  setConfirm]  = useState('')
  const [loading,  setLoading]  = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password !== confirm) { toast.error('Passwords do not match'); return }
    setLoading(true)
    try {
      await api.post('/auth/reset-password', { token, password })
      toast.success('Password updated! Please sign in.')
      nav('/login')
    } catch (err: any) { toast.error(err.response?.data?.error ?? 'Failed to reset password') }
    finally { setLoading(false) }
  }

  return (
    <AuthCard title="Set new password" subtitle="Enter and confirm your new password.">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={labelCls}>New password</label>
          <input className={inputCls} type="password" required minLength={8} autoComplete="new-password"
            value={password} onChange={e => setPassword(e.target.value)} placeholder="Minimum 8 characters" />
        </div>
        <div>
          <label className={labelCls}>Confirm password</label>
          <input className={inputCls} type="password" required minLength={8} autoComplete="new-password"
            value={confirm} onChange={e => setConfirm(e.target.value)} />
        </div>
        <button type="submit" disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 disabled:opacity-50 transition-colors">
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Update password
        </button>
      </form>
    </AuthCard>
  )
}
