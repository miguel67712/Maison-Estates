import axios from 'axios'

const api = axios.create({ baseURL: '/api', headers: { 'Content-Type': 'application/json' } })

api.interceptors.request.use(cfg => {
  const t = localStorage.getItem('access_token')
  if (t) cfg.headers.Authorization = `Bearer ${t}`
  return cfg
})

let refreshing = false
let queue: Array<() => void> = []

api.interceptors.response.use(r => r, async err => {
  const orig = err.config
  if (err.response?.status === 401 && !orig._retry) {
    orig._retry = true
    if (refreshing) return new Promise(res => { queue.push(() => res(api(orig))) })
    refreshing = true
    try {
      const rt = localStorage.getItem('refresh_token')
      if (!rt) throw new Error('no refresh token')
      const { data } = await axios.post('/api/auth/refresh', { refreshToken: rt })
      localStorage.setItem('access_token', data.accessToken)
      localStorage.setItem('refresh_token', data.refreshToken)
      queue.forEach(cb => cb()); queue = []
      orig.headers.Authorization = `Bearer ${data.accessToken}`
      return api(orig)
    } catch {
      ;['access_token', 'refresh_token'].forEach(k => localStorage.removeItem(k))
      window.location.href = '/login'
      return Promise.reject(err)
    } finally { refreshing = false }
  }
  return Promise.reject(err)
})

export default api
