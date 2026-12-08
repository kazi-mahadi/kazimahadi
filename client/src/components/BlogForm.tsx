'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useRef, useState } from 'react'
import { Link, useRouter } from '@/i18n/navigation'
import api from '@/lib/api'
import { useAuth } from '@/context/AuthContext'
import { blogFieldErrors, describeError } from '@/lib/errors'
import { LOCALES, type ApiResponse, type BlogStatus, type Locale, type ManageBlog, type PublicTopic } from '@/lib/types'

const MAX_SIZE = 5 * 1024 * 1024 // same limit as the backend
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp']
const FIELDS = ['title', 'excerpt', 'content'] as const
type Field = (typeof FIELDS)[number]
type Values = Record<Locale, Record<Field, string>>

// same limits as the backend (server/src/utils/translations.js)
const LIMITS: Record<Field, [number, number]> = { title: [3, 150], excerpt: [10, 300], content: [20, 50000] }
// tab labels are always written in their own language, whatever language the UI is in
const TAB_LABEL: Record<Locale, string> = { bn: 'বাংলা', en: 'English' }

const emptyValues = (): Values => ({
  bn: { title: '', excerpt: '', content: '' },
  en: { title: '', excerpt: '', content: '' },
})

export default function BlogForm({ blog }: { blog?: ManageBlog }) {
  const t = useTranslations()
  const router = useRouter()
  const isEdit = !!blog
  const locale = useLocale() as Locale
  const { user } = useAuth()

  // BOTH languages live in ONE state object, so switching tabs never loses anything
  const [values, setValues] = useState<Values>(() => {
    const v = emptyValues()
    if (blog) for (const l of LOCALES) for (const f of FIELDS) v[l][f] = blog.translations[l][f] ?? ''
    return v
  })
  const [tab, setTab] = useState<Locale>('bn')
  const [status, setStatus] = useState<BlogStatus>(blog?.status ?? 'DRAFT')

  // every blog belongs to ONE topic; the list comes from the backend (names in the language of the UI)
  const [topic, setTopic] = useState(blog?.topic?._id ?? '')
  const [topics, setTopics] = useState<PublicTopic[] | null>(null)
  useEffect(() => {
    api
      .get<ApiResponse<PublicTopic[]>>('/topics', { params: { locale } })
      .then((res) => setTopics(res.data.data))
      .catch(() => setTopics([]))
  }, [locale])

  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(blog?.coverImage.url ?? null)
  const objectUrl = useRef<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // keys: "bn.title", "en.content", "coverImage", "general"
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    return () => {
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current)
    }
  }, [])

  const setValue = (l: Locale, f: Field, v: string) => {
    setValues((prev) => ({ ...prev, [l]: { ...prev[l], [f]: v } }))
    if (errors[`${l}.${f}`]) setErrors((p) => ({ ...p, [`${l}.${f}`]: '' }))
  }

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0]
    if (!picked) return
    if (!ALLOWED.includes(picked.type)) {
      setErrors((p) => ({ ...p, coverImage: t('validation.imageType') }))
      e.target.value = ''
      return
    }
    if (picked.size > MAX_SIZE) {
      setErrors((p) => ({ ...p, coverImage: t('validation.imageSize') }))
      e.target.value = ''
      return
    }
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current)
    objectUrl.current = URL.createObjectURL(picked)
    setFile(picked)
    setPreview(objectUrl.current)
    setErrors((p) => ({ ...p, coverImage: '' }))
  }

  const clearNewFile = () => {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current)
    objectUrl.current = null
    setFile(null)
    setPreview(blog?.coverImage.url ?? null) // edit: back to the saved image
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const fieldMessage = (f: Field, value: string): string => {
    const [min, max] = LIMITS[f]
    if (value.length === 0) return status === 'PUBLISHED' ? t('validation.required') : ''
    if (value.length < min || value.length > max) return f === 'content' ? t('validation.minLength', { min }) : t('validation.length', { min, max })
    return ''
  }

  // mirrors the backend rules: lengths always; ALL six fields required to publish; at least one title
  const validate = (): Record<string, string> => {
    const e: Record<string, string> = {}
    for (const l of LOCALES) for (const f of FIELDS) {
      const msg = fieldMessage(f, values[l][f].trim())
      if (msg) e[`${l}.${f}`] = msg
    }
    if (!values.bn.title.trim() && !values.en.title.trim()) e.general = t('validation.titleRequired')
    if (!topic) e.topic = t('validation.topicRequired')
    if (!isEdit && !file) e.coverImage = t('validation.coverRequired')
    return e
  }

  const tabHasErrors = (l: Locale) => FIELDS.some((f) => !!errors[`${l}.${f}`])
  const tabComplete = (l: Locale) => FIELDS.every((f) => values[l][f].trim().length > 0)

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault()
    setFormError('')

    const found = validate()
    setErrors(found)
    if (Object.values(found).some(Boolean)) {
      // open the first tab that has a problem
      const firstBad = LOCALES.find((l) => FIELDS.some((f) => found[`${l}.${f}`]))
      if (firstBad) setTab(firstBad)
      return
    }

    // multipart/form-data. Nested names (translations[bn][title]) are parsed by the backend.
    const data = new FormData()
    for (const l of LOCALES) for (const f of FIELDS) data.append(`translations[${l}][${f}]`, values[l][f].trim())
    data.append('status', status)
    data.append('topic', topic)
    if (file) data.append('coverImage', file)

    setSubmitting(true)
    setProgress(0)
    try {
      const config = {
        onUploadProgress: (p: { loaded: number; total?: number }) => {
          if (p.total) setProgress(Math.round((p.loaded * 100) / p.total))
        },
      }
      if (isEdit) await api.patch(`/blogs/${blog._id}`, data, config)
      else await api.post('/blogs', data, config)
      router.push('/dashboard/blogs')
    } catch (err) {
      const fields = blogFieldErrors(err, t)
      if (Object.keys(fields).length > 0) {
        setErrors(fields)
        const firstBad = LOCALES.find((l) => FIELDS.some((f) => fields[`${l}.${f}`]))
        if (firstBad) setTab(firstBad)
      }
      setFormError(describeError(err, t))
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      {formError && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{formError}</p>}
      {errors.general && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{errors.general}</p>}

      {/* ---------- language tabs ---------- */}
      <div>
        <div role="tablist" aria-label={t('blogForm.tabsLabel')} className="flex gap-2 border-b border-line">
          {LOCALES.map((l) => {
            const active = tab === l
            const bad = tabHasErrors(l)
            const done = tabComplete(l)
            return (
              <button
                key={l}
                type="button"
                role="tab"
                id={`tab-${l}`}
                aria-selected={active}
                aria-controls={`panel-${l}`}
                lang={l}
                onClick={() => setTab(l)}
                className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
                  active ? 'border-accent text-ink' : 'border-transparent text-muted hover:text-ink'
                }`}
              >
                {TAB_LABEL[l]}
                <span
                  className={`inline-block h-2 w-2 rounded-full ${bad ? 'bg-red-500' : done ? 'bg-emerald-500' : 'bg-amber-400'}`}
                  title={bad ? t('blogForm.tabErrors') : done ? t('blogForm.tabComplete') : t('blogForm.tabIncomplete')}
                />
                <span className="sr-only">{bad ? t('blogForm.tabErrors') : done ? t('blogForm.tabComplete') : t('blogForm.tabIncomplete')}</span>
              </button>
            )
          })}
        </div>

        {/* both panels stay in the DOM (just hidden), so typed text and cursor state are never lost */}
        {LOCALES.map((l) => (
          <div key={l} role="tabpanel" id={`panel-${l}`} aria-labelledby={`tab-${l}`} hidden={tab !== l} className="space-y-6 pt-6">
            <div>
              <label htmlFor={`title-${l}`} className="label">{t('blogForm.fieldTitle')} <span className="text-muted">({TAB_LABEL[l]})</span></label>
              <input id={`title-${l}`} lang={l} className="input" value={values[l].title} maxLength={150} onChange={(e) => setValue(l, 'title', e.target.value)} />
              {errors[`${l}.title`] && <p className="mt-1 text-sm text-red-600">{errors[`${l}.title`]}</p>}
            </div>

            <div>
              <label htmlFor={`excerpt-${l}`} className="label">{t('blogForm.fieldExcerpt')} <span className="text-muted">({TAB_LABEL[l]})</span></label>
              <textarea id={`excerpt-${l}`} lang={l} className="input min-h-22.5" value={values[l].excerpt} maxLength={300} onChange={(e) => setValue(l, 'excerpt', e.target.value)} />
              <div className="mt-1 flex justify-between text-sm">
                <span className="text-red-600">{errors[`${l}.excerpt`]}</span>
                <span className="text-muted">{values[l].excerpt.length}/300</span>
              </div>
            </div>

            <div>
              <label htmlFor={`content-${l}`} className="label">{t('blogForm.fieldContent')} <span className="text-muted">({TAB_LABEL[l]})</span></label>
              <textarea
                id={`content-${l}`}
                lang={l}
                className="input min-h-80 leading-7"
                value={values[l].content}
                onChange={(e) => setValue(l, 'content', e.target.value)}
                placeholder={t('blogForm.contentPlaceholder')}
              />
              {errors[`${l}.content`] && <p className="mt-1 text-sm text-red-600">{errors[`${l}.content`]}</p>}
            </div>
          </div>
        ))}
      </div>

      {/* ---------- shared fields (outside the tabs) ---------- */}
      <div>
        <label htmlFor="topic" className="label">{t('topics.select')}</label>
        <select
          id="topic"
          className="input max-w-sm"
          value={topic}
          disabled={topics === null}
          onChange={(e) => {
            setTopic(e.target.value)
            if (errors.topic) setErrors((p) => ({ ...p, topic: '' }))
          }}
        >
          <option value="">{topics === null ? t('blogForm.topicLoading') : t('blogForm.topicPlaceholder')}</option>
          {topics?.map((tp) => (
            <option key={tp._id} value={tp._id}>{tp.name}</option>
          ))}
        </select>
        {topics !== null && topics.length === 0 && (
          <p className="mt-1 text-sm text-muted">
            {t('topics.none')} —{' '}
            {user?.role === 'ADMIN' ? (
              <Link href="/dashboard/topics" className="text-accent underline">{t('topics.add')}</Link>
            ) : (
              t('blogForm.noTopicsAskAdmin')
            )}
          </p>
        )}
        {errors.topic && <p className="mt-1 text-sm text-red-600">{errors.topic}</p>}
      </div>

      <div>
        <span className="label">{t('blogForm.coverLabel')}</span>
        {preview && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt={t('blogForm.previewAlt')} className="mb-3 aspect-video w-full max-w-lg rounded-2xl border border-line object-cover" />
        )}
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            id="coverImage"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={onFileChange}
            className="block text-sm file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-ink file:px-4 file:py-2 file:text-sm file:text-white"
          />
          {file && (
            <button type="button" className="text-sm text-muted underline" onClick={clearNewFile}>
              {isEdit ? t('blogForm.keepCurrent') : t('blogForm.removeImage')}
            </button>
          )}
        </div>
        <p className="mt-1 text-xs text-muted">
          {t('blogForm.coverHint')} {isEdit && t('blogForm.coverHintEdit')}
        </p>
        {errors.coverImage && <p className="mt-1 text-sm text-red-600">{errors.coverImage}</p>}
      </div>

      <div>
        <label htmlFor="status" className="label">{t('blogForm.statusLabel')}</label>
        <select id="status" className="input max-w-55" value={status} onChange={(e) => setStatus(e.target.value as BlogStatus)}>
          <option value="DRAFT">{t('status.draft')}</option>
          <option value="PUBLISHED">{t('status.published')}</option>
        </select>
        <p className="mt-1 text-xs text-muted">{t('blogForm.statusHint')}</p>
      </div>

      {submitting && file && (
        <div>
          <div className="h-2 overflow-hidden rounded-full bg-line">
            <div className="h-full bg-accent transition-all" style={{ width: `${progress}%` }} />
          </div>
          <p className="mt-1 text-xs text-muted">{progress < 100 ? t('blogForm.uploading', { percent: progress }) : t('blogForm.processing')}</p>
        </div>
      )}

      <div className="flex gap-3">
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? (file ? t('blogForm.uploadingShort') : t('blogForm.saving')) : isEdit ? t('blogForm.saveChanges') : t('blogForm.create')}
        </button>
        <button type="button" className="btn-outline" disabled={submitting} onClick={() => router.push('/dashboard/blogs')}>
          {t('common.cancel')}
        </button>
      </div>
    </form>
  )
}