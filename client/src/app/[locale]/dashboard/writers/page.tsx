'use client'

import { useFormatter, useTranslations } from 'next-intl'
import { useCallback, useEffect, useState } from 'react'
import { Link } from '@/i18n/navigation'
import api from '@/lib/api'
import { describeError } from '@/lib/errors'
import type { ApiResponse, Writer } from '@/lib/types'
import ProtectedRoute from '@/components/ProtectedRoute'
import Spinner from '@/components/Spinner'
import Modal from '@/components/Modal'
import WriterForm from '@/components/WriterForm'

function WritersContent() {
  const t = useTranslations()
  const format = useFormatter()
  const [writers, setWriters] = useState<Writer[] | null>(null)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [success, setSuccess] = useState('')

  const load = useCallback(async () => {
    setError('')
    try {
      const res = await api.get<ApiResponse<Writer[]>>('/writers')
      setWriters(res.data.data)
    } catch (err) {
      setError(describeError(err, t))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-semibold">{t('writers.title')}</h1>
        <button className="btn-primary" onClick={() => { setSuccess(''); setShowForm(true) }}>{t('writers.add')}</button>
      </div>

      {success && <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{success}</p>}
      {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {!writers && !error && <Spinner label={t('common.loading')} />}

      {writers && writers.length === 0 && <p className="card mt-6 border-dashed py-14 text-center text-muted">{t('writers.empty')}</p>}

      {writers && writers.length > 0 && (
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full min-w-140 text-left text-sm">
            <thead className="border-b border-line text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="p-4 font-medium">{t('writers.colName')}</th>
                <th className="p-4 font-medium">{t('writers.colEmail')}</th>
                <th className="p-4 font-medium">{t('writers.colBlogs')}</th>
                <th className="p-4 font-medium">{t('writers.colDate')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {writers.map((w) => (
                <tr key={w._id}>
                  <td className="p-4 font-medium">{w.fullName || '—'}</td>
                  <td className="p-4 text-muted">{w.email}</td>
                  <td className="p-4">
                    {/* opens "Manage Blogs" filtered to this writer */}
                    <Link href={`/dashboard/blogs?author=${w._id}`} className="font-medium text-accent hover:underline">
                      {format.number(w.blogCount)}
                    </Link>
                  </td>
                  <td className="p-4 text-muted">{format.dateTime(new Date(w.createdAt), { year: 'numeric', month: 'short', day: 'numeric' })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <Modal title={t('writers.modalTitle')} onClose={() => setShowForm(false)}>
          <p className="mb-4 text-sm text-muted">{t('writers.modalHelp')}</p>
          <WriterForm
            onCancel={() => setShowForm(false)}
            onCreated={(name, email) => {
              setShowForm(false)
              setSuccess(t('writers.created', { name, email }))
              load()
            }}
          />
        </Modal>
      )}
    </div>
  )
}

export default function WritersPage() {
  return (
    <ProtectedRoute roles={['ADMIN']}>
      <WritersContent />
    </ProtectedRoute>
  )
}