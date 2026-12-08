import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import { alternatesFor } from '@/lib/seo'
import { fetchBlog } from '@/lib/server-api'
import type { Locale } from '@/lib/types'
import { safeDecode } from '@/lib/utils'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ locale: Locale; slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug: raw } = await params
  const slug = safeDecode(raw)
  const t = await getTranslations({ locale, namespace: 'meta' })
  const { data } = await fetchBlog(slug, locale)
  if (!data) return { title: t('blogNotFoundTitle') }
  return {
    title: data.title,
    description: data.excerpt,
    alternates: alternatesFor(locale, `/blogs/${encodeURIComponent(slug)}`, data.availableLocales),
    openGraph: { title: data.title, description: data.excerpt, images: [data.coverImage.url], type: 'article' },
  }
}

export default async function BlogDetailPage({ params }: Props) {
  const { locale, slug: raw } = await params
  setRequestLocale(locale)
  const t = await getTranslations('blog')
  const format = await getFormatter()

  const { data: blog, status } = await fetchBlog(safeDecode(raw), locale)

  if (status === 404) notFound()
  if (!blog) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="font-serif text-3xl font-semibold">{t('errorTitle')}</h1>
        <p className="mt-3 text-muted">{t('errorText')}</p>
        <Link href="/blogs" className="btn-primary mt-8">{t('backToBlogs')}</Link>
      </div>
    )
  }

  // content is plain text: React escapes it, paragraphs are split on blank lines
  const paragraphs = (blog.content ?? '').split(/\n\s*\n/).filter((p) => p.trim())

  return (
    <article className="px-4 pb-8 pt-12 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <Link href="/blogs" className="text-sm text-muted hover:text-ink">{t('back')}</Link>
        <h1 className="mt-6 font-serif text-4xl font-semibold leading-tight md:text-5xl">{blog.title}</h1>
        <p className="mt-4 text-lg text-muted">{blog.excerpt}</p>
        <div className="mt-6 flex items-center gap-3 border-y border-line py-4 text-sm">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent font-medium uppercase text-white">{blog.author.name.charAt(0)}</span>
          <div>
            <p className="font-medium">{blog.author.name}</p>
            <p className="text-muted">{format.dateTime(new Date(blog.publishedAt), { year: 'numeric', month: 'long', day: 'numeric' })}</p>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-4xl">
        <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-line">
          <Image src={blog.coverImage.url} alt={blog.title} fill priority sizes="(min-width: 896px) 896px, 100vw" className="object-cover" />
        </div>
      </div>

      <div className="mx-auto mt-10 max-w-2xl space-y-6 font-serif text-lg leading-8 text-ink/90 md:text-xl md:leading-9">
        {paragraphs.map((p, i) => (
          <p key={i} className="whitespace-pre-line wrap-break-word">{p.trim()}</p>
        ))}
      </div>
    </article>
  )
}
