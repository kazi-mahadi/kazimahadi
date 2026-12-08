export type Role = 'ADMIN' | 'WRITER'
export type BlogStatus = 'DRAFT' | 'PUBLISHED'

export interface User {
  _id: string
  fullName?: string
  email: string
  role: Role
  createdAt?: string
}

// every success response: { status, data, message, success }
export interface ApiResponse<T> {
  status: number
  data: T
  message: string
  success: boolean
}

// every error response: { success:false, message, error:[{ msg, path, ... }], data:null }
export interface ApiErrorBody {
  success: false
  message: string
  error: { msg?: string; path?: string; code?: string }[]
  data: null
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export type Locale = 'bn' | 'en'
export const LOCALES: Locale[] = ['bn', 'en']

// One language version of a blog
export interface Translation {
  title: string
  excerpt: string
  content?: string // only on GET /blogs/manage/:id
}

// GET /blogs?locale=  and  GET /blogs/:slug?locale=   (public: ONE language, already chosen by the backend)
export interface PublicBlog {
  _id: string
  slug: string
  locale: Locale
  title: string
  excerpt: string
  content?: string // only on the detail endpoint
  availableLocales?: Locale[] // only on the detail endpoint
  topic?: { slug: string; name: string } | null // in lists (null for an old blog without a topic)
  coverImage: { url: string }
  author: { name: string }
  publishedAt: string
  createdAt: string
}

// GET /blogs/manage, /blogs/manage/:id, dashboard recentBlogs   (BOTH languages)
export interface ManageBlog {
  _id: string
  slug: string
  status: BlogStatus
  translations: Record<Locale, Translation>
  missingLocales: Locale[] // languages that are not complete yet
  topic: { _id: string; slug: string; names: Record<Locale, string> } | null
  coverImage: { url: string }
  author: { _id: string; name: string; email: string }
  publishedAt?: string
  createdAt: string
  updatedAt: string
}

export interface Stats {
  role: Role
  totalBlogs: number
  publishedBlogs: number
  draftBlogs: number
  totalWriters?: number // ADMIN only
  recentBlogs: ManageBlog[]
}

export interface Writer {
  _id: string
  email: string
  fullName?: string
  createdAt: string
  blogCount: number // how many blogs this writer has written
}

// GET /topics?locale=  (public: ONE language, + number of published blogs)
export interface PublicTopic {
  _id: string
  slug: string
  name: string
  description: string
  blogCount: number
}

// GET /topics/manage  (ADMIN: both languages, blogCount = all blogs of any status)
export interface ManageTopic {
  _id: string
  slug: string
  translations: Record<Locale, { name: string; description: string }>
  blogCount: number
  createdAt: string
  updatedAt: string
}