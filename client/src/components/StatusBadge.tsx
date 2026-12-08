import { useTranslations } from 'next-intl'
import type { BlogStatus } from '@/lib/types'

export default function StatusBadge({ status }: { status: BlogStatus }) {
  const t = useTranslations('status')
  const published = status === 'PUBLISHED'
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${published ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-700'}`}>
      {published ? t('published') : t('draft')}
    </span>
  )
}
