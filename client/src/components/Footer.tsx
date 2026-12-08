import { getFormatter, getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'

export default async function Footer() {
  const t = await getTranslations('footer')
  const format = await getFormatter()
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-muted sm:flex-row sm:px-6">
        <Link href="/" className="font-serif text-lg font-semibold text-ink">
          Kazimahadi<span className="text-accent">.</span>
        </Link>
        <p>{t('rights', { year: format.number(new Date().getFullYear(), { useGrouping: false }) })}</p>
      </div>
    </footer>
  )
}
