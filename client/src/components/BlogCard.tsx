import Image from 'next/image'
import { getFormatter, getTranslations } from 'next-intl/server'
import { Link } from '@/i18n/navigation'
import type { PublicBlog } from '@/lib/types'

export default async function BlogCard({ blog, featured = false }: { blog: PublicBlog; featured?: boolean }) {
  const t = await getTranslations('card')
  const format = await getFormatter()
  const href = `/blogs/${encodeURIComponent(blog.slug)}`

  return (
    <article className={featured ? 'group grid gap-6 md:grid-cols-2 md:gap-10' : 'group'}>
      <Link href={href} className="block overflow-hidden rounded-2xl bg-line">
        <div className={`relative w-full ${featured ? 'aspect-4/3' : 'aspect-16/10'}`}>
          <Image
            src={blog.coverImage.url}
            alt={blog.title}
            fill
            sizes={featured ? '(min-width: 768px) 560px, 100vw' : '(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw'}
            className="object-cover transition duration-500 group-hover:scale-105"
          />
        </div>
      </Link>

      <div className={featured ? 'flex flex-col justify-center' : 'mt-4'}>
        <p className="text-xs font-medium uppercase tracking-wider text-accent">
          {featured && <span>{t('featured')}{blog.topic ? ' · ' : ''}</span>}
          {blog.topic ? (
            <Link href={`/blogs?topic=${encodeURIComponent(blog.topic.slug)}`} className="hover:underline">{blog.topic.name}</Link>
          ) : (
            !featured && t('article')
          )}
        </p>
        <h3 className={`mt-2 font-serif font-semibold leading-snug ${featured ? 'text-3xl md:text-4xl' : 'text-xl'}`}>
          <Link href={href} className="transition group-hover:text-accent">
            {blog.title}
          </Link>
        </h3>
        <p className={`mt-3 text-muted ${featured ? 'text-base' : 'line-clamp-3 text-sm'}`}>{blog.excerpt}</p>
        <p className="mt-4 text-xs text-muted">
          <span className="font-medium text-ink">{blog.author.name}</span> · {format.dateTime(new Date(blog.publishedAt), { year: 'numeric', month: 'short', day: 'numeric' })}
        </p>
      </div>
    </article>
  )
}