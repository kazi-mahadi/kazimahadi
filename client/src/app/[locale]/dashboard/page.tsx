'use client'

import Image from 'next/image'
import { useFormatter, useLocale, useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { Link } from '@/i18n/navigation'
import api from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { describeError } from '@/lib/errors'
import type { ApiResponse, Locale, Stats } from '@/lib/types'
import { pickTitle } from '@/lib/utils'
import Spinner from '@/components/Spinner'
import StatusBadge from '@/components/StatusBadge'

export default function DashboardPage() {
  const t = useTranslations()
  const locale = useLocale() as Locale
  const format = useFormatter()
  const { user } = useAuth()
  const [stats, setStats] = useState<Stats | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get<ApiResponse<Stats>>('/dashboard/stats')
      .then((res) => setStats(res.data.data))
      .catch((err) => setError(describeError(err, t)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const isAdmin = user?.role === 'ADMIN'

  const cards = stats
    ? [
        { label: isAdmin ? t('dashboard.totalBlogs') : t('dashboard.myBlogs'), value: stats.totalBlogs },
        { label: t('dashboard.published'), value: stats.publishedBlogs },
        { label: t('dashboard.drafts'), value: stats.draftBlogs },
        ...(isAdmin ? [{ label: t('dashboard.writers'), value: stats.totalWriters ?? 0 }] : []),
      ]
    : []

  return (
    <div>
      <h1 className="font-serif text-3xl font-semibold">{isAdmin ? t('dashboard.adminTitle') : t('dashboard.writerTitle')}</h1>
      <p className="mt-1 text-sm text-muted">{t('dashboard.signedInAs', { email: user?.email ?? '' })}</p>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/dashboard/blogs/new" className="btn-primary">{t('dashboard.addBlog')}</Link>
        <Link href="/dashboard/blogs" className="btn-outline">{t('dashboard.manageBlogs')}</Link>
        {isAdmin && <Link href="/dashboard/writers" className="btn-outline">{t('dashboard.manageWriters')}</Link>}
      </div>

      {error && <p className="mt-8 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {!stats && !error && <Spinner label={t('common.loading')} />}

      {stats && (
        <>
          <div className={`mt-8 grid grid-cols-2 gap-4 ${isAdmin ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
            {cards.map((c) => (
              <div key={c.label} className="card p-5">
                <p className="text-sm text-muted">{c.label}</p>
                <p className="mt-1 font-serif text-4xl font-semibold">{format.number(c.value)}</p>
              </div>
            ))}
          </div>

          <h2 className="mt-10 font-serif text-xl font-semibold">{t('dashboard.recent')}</h2>
          {stats.recentBlogs.length === 0 ? (
            <p className="card mt-3 border-dashed py-10 text-center text-sm text-muted">
              {t('dashboard.noBlogs')} <Link href="/dashboard/blogs/new" className="text-accent underline">{t('dashboard.writeFirst')}</Link>
            </p>
          ) : (
            <ul className="card mt-3 divide-y divide-line">
              {stats.recentBlogs.map((b) => (
                <li key={b._id} className="flex items-center gap-4 p-4">
                  <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-line">
                    <Image src={b.coverImage.url} alt="" fill sizes="64px" className="object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{pickTitle(b, locale, t('manage.untitled'))}</p>
                    <p className="text-xs text-muted">
                      {isAdmin && `${b.author.name} · `}
                      {format.dateTime(new Date(b.createdAt), { year: 'numeric', month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                  <StatusBadge status={b.status} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}
