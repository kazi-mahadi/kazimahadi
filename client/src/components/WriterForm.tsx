'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import api from '@/lib/api'
import { describeError } from '@/lib/errors'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function WriterForm({ onCreated, onCancel }: { onCreated: (name: string, email: string) => void; onCancel: () => void }) {
  const t = useTranslations()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<{ fullName?: string; email?: string; password?: string }>({})
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    // same rules as the backend: name 2-80, valid email, password 8-72
    const name = fullName.trim()
    const mail = email.trim().toLowerCase()
    const found: typeof errors = {}
    if (name.length < 2 || name.length > 80) found.fullName = t('validation.fullName', { min: 2, max: 80 })
    if (!EMAIL_RE.test(mail)) found.email = t('validation.email')
    if (password.length < 8 || password.length > 72) found.password = t('validation.passwordLength', { min: 8, max: 72 })
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSubmitting(true)
    try {
      await api.post('/writers', { fullName: name, email: mail, password })
      onCreated(name, mail)
    } catch (err) {
      setError(describeError(err, t)) // e.g. 409 -> "A user with this email already exists"
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div>
        <label htmlFor="writer-name" className="label">{t('writers.fullNameLabel')}</label>
        <input id="writer-name" className="input" value={fullName} maxLength={80} onChange={(e) => setFullName(e.target.value)} autoFocus />
        {errors.fullName && <p className="mt-1 text-sm text-red-600">{errors.fullName}</p>}
      </div>

      <div>
        <label htmlFor="writer-email" className="label">{t('writers.emailLabel')}</label>
        <input id="writer-email" type="email" className="input" placeholder="writer@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
      </div>

      <div>
        <label htmlFor="writer-password" className="label">{t('writers.passwordLabel')}</label>
        <div className="flex gap-2">
          <input
            id="writer-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            className="input"
            value={password}
            maxLength={72}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button type="button" className="btn-outline shrink-0" onClick={() => setShowPassword((v) => !v)}>
            {showPassword ? t('writers.hidePassword') : t('writers.showPassword')}
          </button>
        </div>
        <p className="mt-1 text-xs text-muted">{t('writers.passwordHint')}</p>
        {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password}</p>}
      </div>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" className="btn-outline" onClick={onCancel} disabled={submitting}>{t('common.cancel')}</button>
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? t('writers.submitting') : t('writers.submit')}
        </button>
      </div>
    </form>
  )
}