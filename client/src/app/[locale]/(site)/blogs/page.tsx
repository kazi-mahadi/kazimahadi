import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import BlogList from '@/components/BlogList'
import Pagination from '@/components/Pagination'
import TopicFilter from '@/components/TopicFilter'
import { Link } from '@/i18n/navigation'
import { alternatesFor } from '@/lib/seo'
import { fetchBlogs, fetchTopics } from '@/lib/server-api'
import type { Locale } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'meta' })
  return { title: t('blogsTitle'), alternates: alternatesFor(locale, '/blogs') }
}

export default async function BlogsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: Locale }>
  searchParams: Promise<{ search?: string; page?: string; topic?: string }>
}) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('home') // offline / loadError texts
  const tb = await getTranslations('blogs')
  const tt = await getTranslations('topics')

  const sp = await searchParams
  const search = (sp.search ?? '').trim().slice(0, 60)
  const page = Math.max(parseInt(sp.page ?? '1') || 1, 1)
  const topicSlug = (sp.topic ?? '').trim().slice(0, 80)

  // blogs and topics are independent, so they are fetched at the same time.
  // Search + topic + page are all sent to the backend, which filters in MongoDB (language = the URL's language).
  const [blogsRes, topicsRes] = await Promise.all([
    fetchBlogs({ locale, page, limit: 9, search, topic: topicSlug }),
    fetchTopics(locale),
  ])
  const { data, status } = blogsRes
  const topics = topicsRes.data ?? []
  const topicGone = !!topicSlug && status === 404 // the topic was deleted (or never existed)

  const allHref = search ? `/blogs?search=${encodeURIComponent(search)}` : '/blogs'

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="font-serif text-4xl font-semibold md:text-5xl">{tb('title')}</h1>

      {/* plain GET form: works without client JavaScript. The language is in the URL (/bn/blogs, /en/blogs).
          The hidden field keeps the chosen topic while searching. */}
      <form action={`/${locale}/blogs`} method="get" className="mt-6 flex max-w-md gap-2" role="search">
        {topicSlug && !topicGone && <input type="hidden" name="topic" value={topicSlug} />}
        <input name="search" defaultValue={search} placeholder={tb('searchPlaceholder')} className="input" aria-label={tb('searchLabel')} maxLength={60} />
        <button type="submit" className="btn-primary">{tb('searchButton')}</button>
      </form>

      <TopicFilter topics={topics} selected={topicGone ? undefined : topicSlug || undefined} search={search} />

      {/* the selected topic, clearly, with a way back to all blogs */}
      {data?.topic && (
        <div className="mt-8 rounded-2xl border border-line bg-white p-5">
          <h2 className="font-serif text-2xl font-semibold">{tt('selected', { name: data.topic.name })}</h2>
          {data.topic.description && <p className="mt-1 text-muted">{data.topic.description}</p>}
          <Link href={allHref} className="mt-3 inline-block text-sm font-medium text-accent hover:underline">{tt('viewAll')}</Link>
        </div>
      )}

      <div className="mt-10">
        {topicGone ? (
          <div className="rounded-2xl border border-dashed border-line py-16 text-center">
            <p className="text-muted">{tt('topicGone')}</p>
            <Link href={allHref} className="btn-primary mt-5">{tt('viewAll')}</Link>
          </div>
        ) : data === null ? (
          <p className="rounded-2xl border border-dashed border-line py-16 text-center text-muted">{status === 0 ? t('offline') : t('loadError')}</p>
        ) : (
          <>
            <BlogList
              blogs={data.blogs}
              emptyMessage={search ? tb('noResults', { query: search }) : data.topic ? tt('emptyTopic') : tb('empty')}
            />
            <Pagination pagination={data.pagination} basePath="/blogs" search={search} topic={data.topic ? topicSlug : undefined} />
          </>
        )}
      </div>
    </div>
  )
}