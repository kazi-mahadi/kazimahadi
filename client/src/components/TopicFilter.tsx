import { getFormatter, getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import type { PublicTopic } from '@/lib/types'

export default async function TopicFilter({ topics, selected, search }: { topics: PublicTopic[]; selected?: string; search?: string }) {
  const t = await getTranslations('topics')
  const format = await getFormatter()

  const href = (slug?: string) => {
    const qs = new URLSearchParams()
    if (slug) qs.set('topic', slug)
    if (search) qs.set('search', search)
    const q = qs.toString()
    return q ? `/blogs?${q}` : '/blogs'
  }

  if (topics.length === 0) {
    return <p className="mt-8 text-sm text-muted">{t('none')}</p>
  }

  const chip = (active: boolean) =>
    `inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm transition ${
      active ? 'border-accent bg-accent text-white' : 'border-line bg-white text-ink hover:border-ink'
    }`

  return (
    <nav className="mt-8" aria-label={t('filterBy')}>
      <p className="mb-3 text-xs font-medium uppercase tracking-wider text-muted">{t('filterBy')}</p>
      <div className="flex flex-wrap gap-2">
        <Link href={href()} className={chip(!selected)} aria-current={!selected ? 'page' : undefined}>
          {t('all')}
        </Link>
        {topics.map((topic) => (
          <Link key={topic._id} href={href(topic.slug)} className={chip(selected === topic.slug)} aria-current={selected === topic.slug ? 'page' : undefined}>
            {topic.name}
            <span className={`text-xs ${selected === topic.slug ? 'text-white/80' : 'text-muted'}`}>{format.number(topic.blogCount)}</span>
          </Link>
        ))}
      </div>
    </nav>
  )
}