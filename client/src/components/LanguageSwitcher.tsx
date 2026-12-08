'use client'

import { useLocale, useTranslations } from 'next-intl'
import { usePathname, useRouter } from '@/i18n/navigation'
import { routing } from '@/i18n/routing'

export default function LanguageSwitcher() {
  const t = useTranslations('language')
  const names = useTranslations('languages')
  const locale = useLocale()
  const pathname = usePathname()
  const router = useRouter()

  const switchTo = (next: (typeof routing.locales)[number]) => {
    if (next === locale) return
    router.replace(`${pathname}${window.location.search}`, { locale: next })
  }

  return (
    <div role="group" aria-label={t('switchTo')} className="inline-flex rounded-full border border-line bg-white p-0.5 text-sm">
      {routing.locales.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          onClick={() => switchTo(l)}
          aria-pressed={l === locale}
          className={`rounded-full px-3 py-1 font-medium transition ${l === locale ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`}
        >
          {l === 'bn' ? 'বাংলা' : 'English'}
          <span className="sr-only"> ({names(l)})</span>
        </button>
      ))}
    </div>
  )
}
