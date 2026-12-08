import { getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import type { Pagination as P } from '@/lib/types'

// Server-rendered links, no client JS needed. Keeps the topic and the search term in the URL.
export default async function Pagination({ pagination, basePath, search, topic }: { pagination: P; basePath: string; search?: string; topic?: string }) {
  const t = await getTranslations('pagination')
  const { page, totalPages } = pagination
  if (totalPages <= 1) return null

  const href = (p: number) => {
    const qs = new URLSearchParams()
    if (topic) qs.set('topic', topic)
    if (search) qs.set('search', search)
    if (p > 1) qs.set('page', String(p))
    const q = qs.toString()
    return q ? `${basePath}?${q}` : basePath
  }

  return (
    <nav className="mt-12 flex items-center justify-center gap-4 text-sm" aria-label={t('label')}>
      {page > 1 ? (
        <Link href={href(page - 1)} className="btn-outline">{t('previous')}</Link>
      ) : (
        <span className="btn-outline pointer-events-none opacity-40">{t('previous')}</span>
      )}
      <span className="text-muted">{t('pageOf', { page, total: totalPages })}</span>
      {page < totalPages ? (
        <Link href={href(page + 1)} className="btn-outline">{t('next')}</Link>
      ) : (
        <span className="btn-outline pointer-events-none opacity-40">{t('next')}</span>
      )}
    </nav>
  )
}