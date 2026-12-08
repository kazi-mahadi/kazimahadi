import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'

export default async function NotFound() {
  const t = await getTranslations('notFound')
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="text-sm font-medium text-accent">{t('code')}</p>
      <h1 className="mt-2 font-serif text-4xl font-semibold">{t('title')}</h1>
      <p className="mt-3 text-muted">{t('text')}</p>
      <Link href="/" className="btn-primary mt-8">
        {t('home')}
      </Link>
    </div>
  )
}
