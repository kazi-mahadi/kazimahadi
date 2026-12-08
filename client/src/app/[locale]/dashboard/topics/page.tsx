'use client'

import { useFormatter, useLocale, useTranslations } from 'next-intl'
import { useCallback, useEffect, useState } from 'react'
import api from '@/lib/api'
import { describeError } from '@/lib/errors'
import type { ApiResponse, Locale, ManageTopic } from '@/lib/types'
import ProtectedRoute from '@/components/ProtectedRoute'
import Spinner from '@/components/Spinner'
import Modal from '@/components/Modal'
import ConfirmDialog from '@/components/ConfirmDialog'
import TopicForm from '@/components/TopicForm'

function TopicsContent() {
  const t = useTranslations()
  const locale = useLocale() as Locale
  const other: Locale = locale === 'bn' ? 'en' : 'bn'
  const format = useFormatter()

  const [topics, setTopics] = useState<ManageTopic[] | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [formFor, setFormFor] = useState<ManageTopic | 'new' | null>(null) // 'new' = add, a topic = edit
  const [toDelete, setToDelete] = useState<ManageTopic | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const load = useCallback(async () => {
    setError('')
    try {
      const res = await api.get<ApiResponse<ManageTopic[]>>('/topics/manage')
      setTopics(res.data.data)
    } catch (err) {
      setError(describeError(err, t))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const confirmDelete = async () => {
    if (!toDelete) return
    setDeleting(true)
    setDeleteError('')
    try {
      await api.delete(`/topics/${toDelete._id}`)
      setToDelete(null)
      setNotice(t('topics.deleted'))
      await load()
    } catch (err) {
      setDeleteError(describeError(err, t)) // e.g. 409: the topic still has blogs
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-semibold">{t('topics.manageTitle')}</h1>
        <button className="btn-primary" onClick={() => { setNotice(''); setFormFor('new') }}>{t('topics.add')}</button>
      </div>

      {notice && <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      {error && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {!topics && !error && <Spinner label={t('common.loading')} />}

      {topics && topics.length === 0 && (
        <div className="card mt-6 border-dashed py-14 text-center">
          <p className="font-medium">{t('topics.none')}</p>
          <p className="mt-1 text-sm text-muted">{t('topics.noneHint')}</p>
        </div>
      )}

      {topics && topics.length > 0 && (
        <div className="card mt-6 overflow-x-auto">
          <table className="w-full min-w-155 text-left text-sm">
            <thead className="border-b border-line text-xs uppercase tracking-wider text-muted">
              <tr>
                <th className="p-4 font-medium">{t('topics.name')}</th>
                <th className="p-4 font-medium">{t('topics.colSlug')}</th>
                <th className="p-4 font-medium">{t('topics.colBlogs')}</th>
                <th className="p-4 text-end font-medium">{t('manage.colActions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {topics.map((tp) => (
                <tr key={tp._id}>
                  <td className="p-4">
                    <span className="font-medium">{tp.translations[locale].name}</span>
                    <span lang={other} className="block text-xs text-muted">{tp.translations[other].name}</span>
                  </td>
                  <td className="p-4 text-muted">{tp.slug}</td>
                  <td className="p-4">{format.number(tp.blogCount)}</td>
                  <td className="p-4">
                    <div className="flex justify-end gap-2">
                      <button className="btn-outline px-4! py-1.5!" onClick={() => { setNotice(''); setFormFor(tp) }}>{t('manage.edit')}</button>
                      <button
                        className="btn-outline px-4! py-1.5! text-red-600! hover:border-red-600!"
                        onClick={() => { setDeleteError(''); setNotice(''); setToDelete(tp) }}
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
      )}

      {formFor && (
        <Modal title={formFor === 'new' ? t('topics.add') : t('topics.edit')} onClose={() => setFormFor(null)}>
          <TopicForm
            topic={formFor === 'new' ? undefined : formFor}
            onCancel={() => setFormFor(null)}
            onSaved={() => {
              setNotice(formFor === 'new' ? t('topics.created') : t('topics.updated'))
              setFormFor(null)
              load()
            }}
          />
        </Modal>
      )}

      {toDelete && (
        <ConfirmDialog
          title={t('topics.deleteTitle')}
          message={t('topics.deleteMessage', { name: toDelete.translations[locale].name })}
          confirmLabel={t('topics.delete')}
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

export default function TopicsPage() {
  return (
    <ProtectedRoute roles={['ADMIN']}>
      <TopicsContent />
    </ProtectedRoute>
  )
}