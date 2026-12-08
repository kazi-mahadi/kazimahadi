import axios from 'axios'

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5001/api/v1'

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (typeof window !== 'undefined' && axios.isAxiosError(error) && error.response?.status === 401 && !(error.config?.url ?? '').startsWith('/auth/')) {
      const match = window.location.pathname.match(/^\/(bn|en)(\/dashboard.*)$/)
      if (match) window.location.assign(`/${match[1]}/login?next=${encodeURIComponent(match[2])}`)
    }
    return Promise.reject(error)
  },
)

export default api
