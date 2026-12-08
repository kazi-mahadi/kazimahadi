import axios from 'axios'
import type { Locale } from './types'

const MESSAGE_KEYS: Record<string, string> = {
  'Invalid email or password': 'invalidCredentials',
  'too many request': 'tooManyRequests',
  'Authentication required': 'sessionExpired',
  'Session expired, please log in again': 'sessionExpired',
  'Invalid token': 'sessionExpired',
  'User no longer exists': 'sessionExpired',
  'You do not have permission to do this': 'forbidden',
  'You can only modify your own blogs': 'ownOnly',
  'Blog not found': 'blogNotFound',
  'Route not found': 'notFound',
  'Cover image is required': 'coverRequired',
  'Only JPG, PNG or WebP images are allowed': 'imageType',
  'File is not a valid JPG, PNG or WebP image': 'imageInvalid',
  'Image must be 5 MB or smaller': 'imageSize',
  'Image upload failed, please try again': 'imageUpload',
  'A user with this email already exists': 'emailExists',
  'Could not generate a unique URL, please try again': 'slugConflict',
  'Internal server error': 'server',
  'Duplicate value': 'duplicate',
  'A topic with this name already exists': 'topicExists',
  'Topic not found': 'topicNotFound',
  'This topic still has blogs and cannot be deleted': 'topicInUse',
  'Invalid locale': 'generic',
  'unvalid value': 'validation',
}

type T = (key: string, values?: Record<string, string | number>) => string

interface ApiErrorItem {
  path?: string
  code?: string
  count?: number
}

const items = (err: unknown): ApiErrorItem[] => {
  if (!axios.isAxiosError(err)) return []
  return ((err.response?.data as { error?: ApiErrorItem[] } | undefined)?.error ?? []) as ApiErrorItem[]
}

export function describeError(err: unknown, t: T): string {
  if (!axios.isAxiosError(err)) return t('errors.generic')
  if (!err.response) return t('errors.network')
  const message = (err.response.data as { message?: string } | undefined)?.message ?? ''
  const key = MESSAGE_KEYS[message]
  if (key && key !== 'validation') return t(`errors.${key}`, { count: items(err)[0]?.count ?? 0 })
  if (key === 'validation') {
    // writer form: tell which field is wrong
    const paths = items(err).map((i) => i.path)
    if (paths.includes('fullName')) return t('validation.fullName', { min: 2, max: 80 })
    if (paths.includes('email')) return t('validation.email')
    if (paths.includes('password')) return t('validation.passwordLength', { min: 8, max: 72 })
    return t('errors.validation')
  }
  return err.response.status >= 500 ? t('errors.server') : t('errors.generic')
}

export function blogFieldErrors(err: unknown, t: T): Record<string, string> {
  const out: Record<string, string> = {}
  const LIMITS = { title: [3, 150], excerpt: [10, 300], content: [20, 50000] } as const
  for (const item of items(err)) {
    if (item.path === 'topic') {
      out.topic = item.code === 'topic_not_found' ? t('validation.topicNotFound') : t('validation.topicRequired')
      continue
    }
    const m = item.path?.match(/^translations\.(bn|en)\.(title|excerpt|content)$/)
    if (m) {
      const [, locale, field] = m as unknown as [string, Locale, 'title' | 'excerpt' | 'content']
      const [min, max] = LIMITS[field]
      out[`${locale}.${field}`] =
        item.code === 'required' ? t('validation.required') : field === 'content' ? t('validation.minLength', { min }) : t('validation.length', { min, max })
    } else if (item.code === 'title_required') {
      out.general = t('validation.titleRequired')
    }
  }
  return out
}

export function topicFieldErrors(err: unknown, t: T): Record<string, string> {
  const out: Record<string, string> = {}
  for (const item of items(err)) {
    const m = item.path?.match(/^translations\.(bn|en)\.(name|description)$/)
    if (!m) continue
    const [, locale, field] = m
    out[`${locale}.${field}`] =
      item.code === 'duplicate' ? t('validation.topicDuplicate')
      : item.code === 'required' ? t('validation.required')
      : field === 'name' ? t('validation.topicNameLength', { min: 2, max: 60 })
      : t('validation.topicDescLength', { max: 300 })
  }
  return out
}