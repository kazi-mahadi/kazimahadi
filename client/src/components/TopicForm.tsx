'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import api from '@/lib/api'
import { describeError, topicFieldErrors } from '@/lib/errors'
import { LOCALES, type ApiResponse, type Locale, type ManageTopic } from '@/lib/types'

const NAME = { min: 2, max: 60 }
const DESC_MAX = 300
type Values = Record<Locale, { name: string; description: string }>

// Create (no `topic` prop) or edit (with `topic`) a topic. Name + optional description in BOTH languages.
export default function TopicForm({ topic, onSaved, onCancel }: { topic?: ManageTopic; onSaved: (topic: ManageTopic) => void; onCancel: () => void }) {
  const t = useTranslations()
  const [values, setValues] = useState<Values>({
    bn: { name: topic?.translations.bn.name ?? '', description: topic?.translations.bn.description ?? '' },
    en: { name: topic?.translations.en.name ?? '', description: topic?.translations.en.description ?? '' },
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const set = (l: Locale, f: 'name' | 'description', v: string) => setValues((p) => ({ ...p, [l]: { ...p[l], [f]: v } }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    // same rules as the backend
    const found: Record<string, string> = {}
    for (const l of LOCALES) {
      const name = values[l].name.trim()
      if (!name) found[`${l}.name`] = t('validation.required')
      else if (name.length < NAME.min || name.length > NAME.max) found[`${l}.name`] = t('validation.topicNameLength', NAME)
      if (values[l].description.trim().length > DESC_MAX) found[`${l}.description`] = t('validation.topicDescLength', { max: DESC_MAX })
    }
    setErrors(found)
    if (Object.keys(found).length > 0) return

    const body = {
      translations: {
        bn: { name: values.bn.name.trim(), description: values.bn.description.trim() },
        en: { name: values.en.name.trim(), description: values.en.description.trim() },
      },
    }

    setSubmitting(true)
    try {
      const res = topic
        ? await api.patch<ApiResponse<ManageTopic>>(`/topics/${topic._id}`, body)
        : await api.post<ApiResponse<ManageTopic>>('/topics', body)
      onSaved(res.data.data)
    } catch (err) {
      const fields = topicFieldErrors(err, t) // e.g. duplicate name -> shown under that language's field
      if (Object.keys(fields).length > 0) setErrors(fields)
      setError(describeError(err, t))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <fieldset className="space-y-3">
        <legend className="label">{t('topics.name')}</legend>
        {LOCALES.map((l) => (
          <div key={l}>
            <label htmlFor={`topic-name-${l}`} className="mb-1 block text-xs text-muted">{t(`languages.${l}`)}</label>
            <input id={`topic-name-${l}`} lang={l} className="input" value={values[l].name} maxLength={NAME.max} onChange={(e) => set(l, 'name', e.target.value)} autoFocus={l === 'bn'} />
            {errors[`${l}.name`] && <p className="mt-1 text-sm text-red-600">{errors[`${l}.name`]}</p>}
          </div>
        ))}
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="label">{t('topics.description')}</legend>
        {LOCALES.map((l) => (
          <div key={l}>
            <label htmlFor={`topic-desc-${l}`} className="mb-1 block text-xs text-muted">{t(`languages.${l}`)}</label>
            <textarea id={`topic-desc-${l}`} lang={l} className="input min-h-17.5" value={values[l].description} maxLength={DESC_MAX} onChange={(e) => set(l, 'description', e.target.value)} />
            {errors[`${l}.description`] && <p className="mt-1 text-sm text-red-600">{errors[`${l}.description`]}</p>}
          </div>
        ))}
        <p className="text-xs text-muted">{t('topics.descHint')}</p>
      </fieldset>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="flex justify-end gap-3 pt-1">
        <button type="button" className="btn-outline" onClick={onCancel} disabled={submitting}>{t('common.cancel')}</button>
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? t('topics.saving') : topic ? t('topics.save') : t('topics.create')}
        </button>
      </div>
    </form>
  )
}