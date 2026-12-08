import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import BlogCard from '@/components/BlogCard'
import BlogList from '@/components/BlogList'
import { Link } from '@/i18n/navigation'
import { alternatesFor } from '@/lib/seo'
import { fetchBlogs } from '@/lib/server-api'
import type { Locale } from '@/lib/types'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params
  return { title: { absolute: 'Kazimahadi' }, alternates: alternatesFor(locale, '/') }
}

export default async function HomePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('home')

  const { data, status } = await fetchBlogs({ locale, limit: 7 })
  const blogs = data?.blogs ?? []
  const [featured, ...rest] = blogs

  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 md:pt-24">
        <p className="text-sm font-medium uppercase tracking-widest text-accent">{t('eyebrow')}</p>
        <h1 className="mt-4 max-w-3xl font-serif text-5xl font-semibold leading-[1.1] tracking-tight md:text-7xl">{t('heroTitle')}</h1>
        <p className="mt-6 max-w-xl text-lg text-muted">{t('heroText')}</p>
        <div className="mt-8 flex gap-3">
          <Link href="/blogs" className="btn-primary">{t('readBlog')}</Link>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-8 flex items-end justify-between border-b border-line pb-4">
          <h2 className="font-serif text-2xl font-semibold">{t('latest')}</h2>
          <Link href="/blogs" className="text-sm font-medium text-accent hover:underline">{t('viewAll')}</Link>
        </div>

        {data === null ? (
          <p className="rounded-2xl border border-dashed border-line py-16 text-center text-muted">
            {status === 0 ? t('offline') : t('loadError')}
          </p>
        ) : !featured ? (
          <BlogList blogs={[]} emptyMessage={(await getTranslations('blogs'))('empty')} />
        ) : (
          <div className="space-y-16">
            <BlogCard blog={featured} featured />
            {rest.length > 0 && <BlogList blogs={rest} emptyMessage="" />}
          </div>
        )}
      </section>
    </>
  )
}
