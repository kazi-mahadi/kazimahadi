import { defineRouting } from 'next-intl/routing'

export const routing = defineRouting({
  locales: ['bn', 'en'],
  defaultLocale: 'bn', // Bangla first
  localePrefix: 'always', // /bn/... and /en/...
  // Not guessed from the browser's Accept-Language: "/" always means Bangla,
  // unless the visitor already chose a language (remembered in the NEXT_LOCALE cookie, see proxy.ts).
  localeDetection: false,
})

export type Locale = (typeof routing.locales)[number]
