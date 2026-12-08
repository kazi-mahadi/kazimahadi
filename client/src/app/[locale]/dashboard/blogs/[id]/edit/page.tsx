'use client'

import { useTranslations } from 'next-intl'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Link } from '@/i18n/navigation'
import api from '@/lib/api'
import { describeError } from '@/lib/errors'
import type { ApiResponse, ManageBlog } from '@/lib/types'
import BlogForm from '@/components/BlogForm'
import Spinner from '@/components/Spinner'

export default function EditBlogPage() {
  const t = useTranslations()
  const { id } = useParams<{ id: string }>()
  const [blog, setBlog] = useState<ManageBlog | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get<ApiResponse<ManageBlog>>(`/blogs/manage/${id}`)
      .then((res) => setBlog(res.data.data)) 
      .catch((err) => setError(describeError(err, t)))
    
  }, [id])

  return (
    <div className="max-w-3xl">
      <h1 className="font-serif text-3xl font-semibold">{t('blogForm.editTitle')}</h1>
      <div className="mt-8">
        {error ? (
          <div className="card p-6">
            <p className="text-red-700">{error}</p>
            <Link href="/dashboard/blogs" className="btn-outline mt-4">{t('blog.backToBlogs')}</Link>
          </div>
        ) : !blog ? (
          <Spinner label={t('common.loading')} />
        ) : (
          <BlogForm blog={blog} />
        )}
      </div>
    </div>
  )
}
