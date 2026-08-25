import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import api from '@/api/client'
import type { User } from '@/types'

interface AuthCtx {
  user: User | null; loading: boolean
  isAdmin: boolean; isAgentOrOwner: boolean
  login(email: string, password: string): Promise<void>
  register(d: RegisterData): Promise<void>
  logout(): Promise<void>
  refreshUser(): Promise<void>
}
interface RegisterData { full_name: string; email: string; password: string; phone?: string; role?: string }

const Ctx = createContext<AuthCtx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  const hydrate = async () => {
    if (!localStorage.getItem('access_token')) { setLoading(false); return }
    try {
      const { data } = await api.get<User>('/auth/me')
      setUser(data)
    } catch {
      ;['access_token', 'refresh_token'].forEach(k => localStorage.removeItem(k))
      setUser(null)
    } finally { setLoading(false) }
  }

  useEffect(() => { hydrate() }, [])

  const login = async (email: string, password: string) => {
    const { data } = await api.post('/auth/login', { email, password })
    localStorage.setItem('access_token', data.accessToken)
    localStorage.setItem('refresh_token', data.refreshToken)
    setUser(data.user)
  }

  const register = async (d: RegisterData) => {
    const { data } = await api.post('/auth/register', d)
    localStorage.setItem('access_token', data.accessToken)
    localStorage.setItem('refresh_token', data.refreshToken)
    setUser(data.user)
  }

  const logout = async () => {
    const rt = localStorage.getItem('refresh_token')
    try { await api.post('/auth/logout', { refreshToken: rt }) } catch {}
    ;['access_token', 'refresh_token'].forEach(k => localStorage.removeItem(k))
    setUser(null)
  }

  return (
    <Ctx.Provider value={{
      user, loading,
      isAdmin: user?.role === 'admin',
      isAgentOrOwner: ['agent', 'owner', 'admin'].includes(user?.role ?? ''),
      login, register, logout, refreshUser: hydrate,
    }}>
      {children}
    </Ctx.Provider>
  )
}

export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth outside AuthProvider')
  return c
}
