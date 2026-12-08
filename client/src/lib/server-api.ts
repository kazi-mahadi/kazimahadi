import { API_URL } from './api'
import type { ApiResponse, Locale, Pagination, PublicBlog, PublicTopic } from './types'

async function get<T>(path: string): Promise<{ data: T | null; status: number }> {
  try {
    const res = await fetch(`${API_URL}${path}`, { cache: 'no-store' })
    if (!res.ok) return { data: null, status: res.status }
    const json = (await res.json()) as ApiResponse<T>
    return { data: json.data, status: res.status }
  } catch {
    return { data: null, status: 0 }
  }
}

export interface BlogListData {
  blogs: PublicBlog[]
  pagination: Pagination
  topic: { slug: string; name: string; description: string } | null
}

// Same contract as the backend:  GET /blogs?locale=bn|en&page=&limit=&search=
export const fetchBlogs = (params: { locale: Locale; page?: number; limit?: number; search?: string; topic?: string }) => {
  const qs = new URLSearchParams({ locale: params.locale })
  if (params.page) qs.set('page', String(params.page))
  if (params.limit) qs.set('limit', String(params.limit))
  if (params.search) qs.set('search', params.search)
  if (params.topic) qs.set('topic', params.topic)
  return get<BlogListData>(`/blogs?${qs.toString()}`)
}

// GET /blogs/:slug?locale=bn|en
export const fetchBlog = (slug: string, locale: Locale) =>
  get<PublicBlog>(`/blogs/${encodeURIComponent(slug)}?locale=${locale}`)

// GET /topics?locale=bn|en
export const fetchTopics = (locale: Locale) => get<PublicTopic[]>(`/topics?locale=${locale}`)