export const safeDecode = (value: string) => {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

import type { Locale, ManageBlog } from './types'

// Dashboard lists show the title in the language of the UI; if that version has no title yet, the other one.
export const pickTitle = (blog: ManageBlog, locale: Locale, fallback: string) => {
  const other: Locale = locale === 'bn' ? 'en' : 'bn'
  return blog.translations[locale].title || blog.translations[other].title || fallback
}
