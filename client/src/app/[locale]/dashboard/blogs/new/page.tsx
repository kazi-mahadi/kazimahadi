import { getTranslations } from 'next-intl/server'
import BlogForm from '@/components/BlogForm'

export default async function NewBlogPage() {
  const t = await getTranslations('blogForm')
  return (
    <div className="max-w-3xl">
      <h1 className="font-serif text-3xl font-semibold">{t('addTitle')}</h1>
      <p className="mb-8 mt-1 text-sm text-muted">{t('addSubtitle')}</p>
      <BlogForm />
    </div>
  )
}
