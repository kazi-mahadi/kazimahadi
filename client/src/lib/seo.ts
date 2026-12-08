import type { Locale } from './types'

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '')

export const OG_LOCALE: Record<Locale, string> = { bn: 'bn_BD', en: 'en_US' }

import { LOCALES } from './types'

export function alternatesFor(locale: Locale, path: string, available: Locale[] = LOCALES) {
  const url = (l: Locale) => `${SITE_URL}/${l}${path === '/' ? '' : path}`
  const languages: Record<string, string> = {}
  for (const l of available) languages[l] = url(l)
  languages['x-default'] = url(available.includes('bn') ? 'bn' : available[0])
  return { canonical: url(locale), languages }
}
