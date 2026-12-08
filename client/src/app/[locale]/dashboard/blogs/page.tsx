'use client'

import Image from 'next/image'
import { useFormatter, useLocale, useTranslations } from 'next-intl'
import { useCallback, useEffect, useState } from 'react'
import { Link } from '@/i18n/navigation'
import api from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { describeError } from '@/lib/errors'
import type { ApiResponse, Locale, ManageBlog, Pagination, Writer } from '@/lib/types'
import { pickTitle } from '@/lib/utils'
import Spinner from '@/components/Spinner'
import StatusBadge from '@/components/StatusBadge'
import ConfirmDialog from '@/components/ConfirmDialog'

interface ListData {
  blogs: ManageBlog[]
  pagination: Pagination
}

export default function ManageBlogsPage() {
  const t = useTranslations()
  const locale = useLocale() as Locale
  const format = useFormatter()
  const { user } = useAuth()
  const isAdmin = user?.role === 'ADMIN'

  const [page, setPage] = useState(1)
  const [author, setAuthor] = useState('') // ADMIN only: show the blogs of one writer
  const [ready, setReady] = useState(false)
  const [writers, setWriters] = useState<Writer[]>([])
  const [data, setData] = useState<ListData | null>(null)
  const [error, setError] = useState('')
  const [toDelete, setToDelete] = useState<ManageBlog | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(
    async (p: number, authorId: string) => {
      setError('')
      try {
        const res = await api.get<ApiResponse<ListData>>('/blogs/manage', { params: { page: p, limit: 10, ...(authorId && { author: authorId }) } })
        setData(res.data.data)
      } catch (err) {
        setError(describeError(err, t))
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  // start from ?author=<id> (the link on the Writers page)
  useEffect(() => {
    setAuthor(new URLSearchParams(window.location.search).get('author') ?? '')
    setReady(true)
  }, [])

  useEffect(() => {
    if (isAdmin) api.get<ApiResponse<Writer[]>>('/writers').then((res) => setWriters(res.data.data)).catch(() => {})
  }, [isAdmin])

  useEffect(() => {
    if (ready) load(page, author)
  }, [page, author, ready, load])

  const confirmDelete = async () => {
    if (!toDelete) return
    setDeleting(true)
    setDeleteError('')
    try {
      await api.delete(`/blogs/${toDelete._id}`)
      setToDelete(null)
      setNotice(t('manage.deleted'))
      if (data && data.blogs.length === 1 && page > 1) setPage(page - 1)
      else await load(page, author)
    } catch (err) {
      setDeleteError(describeError(err, t))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-semibold">{t('manage.title')}</h1>
        <Link href="/dashboard/blogs/new" className="btn-primary">{t('manage.add')}</Link>
      </div>

      {isAdmin && writers.length > 0 && (
        <div className="mt-5 flex items-center gap-3">
          <label htmlFor="author-filter" className="text-sm text-muted">{t('manage.filterLabel')}</label>
          <select
            id="author-filter"
            className="input max-w-xs"
            value={author}
            onChange={(e) => { setAuthor(e.target.value); setPage(1) }}
          >
            <option value="">{t('manage.allWriters')}</option>
            {writers.map((w) => (
              <option key={w._id} value={w._id}>{w.fullName || w.email}</option>
            ))}
          </select>
        </div>
      )}

      {notice && <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {!data && !error && <Spinner label={t('common.loading')} />}

      {data && data.blogs.length === 0 && <p className="card mt-6 border-dashed py-14 text-center text-muted">{t('manage.empty')}</p>}

      {data && data.blogs.length > 0 && (
        <>
          <div className="card mt-6 overflow-x-auto">
            <table className="w-full min-w-180 text-left text-sm">
              <thead className="border-b border-line text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th className="p-4 font-medium">{t('manage.colBlog')}</th>
                  <th className="p-4 font-medium">{t('manage.colStatus')}</th>
                  <th className="p-4 font-medium">{t('manage.colAuthor')}</th>
                  <th className="p-4 font-medium">{t('manage.colDate')}</th>
                  <th className="p-4 text-end font-medium">{t('manage.colActions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.blogs.map((b) => (
                  <tr key={b._id}>
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-line">
                          <Image src={b.coverImage.url} alt="" fill sizes="64px" className="object-cover" />
                        </div>
                        <div className="max-w-65">
                          <span className="line-clamp-2 font-medium">{pickTitle(b, locale, t('manage.untitled'))}</span>
                          {/* a translation that is not complete yet is marked clearly */}
                          {b.missingLocales.map((l) => (
                            <span key={l} className="mt-1 mr-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                              {t('manage.missing', { language: t(`languages.${l}`) })}
                            </span>
                          ))}
                        </div>
                      </div>
                    </td>
                    <td className="p-4"><StatusBadge status={b.status} /></td>
                    <td className="p-4">
                      <span className="text-ink">{b.author.name}</span>
                      {isAdmin && <span className="block text-xs text-muted">{b.author.email}</span>}
                    </td>
                    <td className="whitespace-nowrap p-4 text-muted">{format.dateTime(new Date(b.createdAt), { year: 'numeric', month: 'short', day: 'numeric' })}</td>
                    <td className="p-4">
                      <div className="flex justify-end gap-2">
                        <Link href={`/dashboard/blogs/${b._id}/edit`} className="btn-outline px-4! py-1.5!">{t('manage.edit')}</Link>
                        <button
                          className="btn-outline px-4! py-1.5! text-red-600! hover:border-red-600!"
                          onClick={() => { setDeleteError(''); setNotice(''); setToDelete(b) }}
                        >
                          {t('manage.delete')}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {data.pagination.totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-4 text-sm">
              <button className="btn-outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>{t('pagination.previous')}</button>
              <span className="text-muted">{t('pagination.pageOf', { page: data.pagination.page, total: data.pagination.totalPages })}</span>
              <button className="btn-outline" disabled={page >= data.pagination.totalPages} onClick={() => setPage(page + 1)}>{t('pagination.next')}</button>
            </div>
          )}
        </>
      )}

      {toDelete && (
        <ConfirmDialog
          title={t('manage.deleteTitle')}
          message={t('manage.deleteMessage', { title: pickTitle(toDelete, locale, t('manage.untitled')) })}
          confirmLabel={t('manage.delete')}
          loadingLabel={t('manage.deleting')}
          loading={deleting}
          error={deleteError}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </div>
  )
}