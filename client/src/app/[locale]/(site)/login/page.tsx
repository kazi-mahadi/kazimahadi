'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { useRouter } from '@/i18n/navigation'
import { useAuth } from '@/context/AuthContext'
import { describeError } from '@/lib/errors'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const getNext = () => {
  const next = new URLSearchParams(window.location.search).get('next')
  return next && next.startsWith('/dashboard') ? next : '/dashboard'
}

export default function LoginPage() {
  const t = useTranslations()
  const router = useRouter()
  const { user, loading, login } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!loading && user) router.replace(getNext())
  }, [loading, user, router])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')

    const found: typeof errors = {}
    if (!EMAIL_RE.test(email.trim())) found.email = t('validation.email')
    if (!password) found.password = t('validation.password')
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setSubmitting(true)
    try {
      await login(email.trim(), password)
      router.replace(getNext())
    } catch (err) {
      setFormError(describeError(err, t))
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
      <h1 className="font-serif text-4xl font-semibold">{t('login.title')}</h1>
      <p className="mt-2 text-muted">{t('login.subtitle')}</p>

      <form onSubmit={submit} noValidate className="card mt-8 space-y-5 p-6">
        {formError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}

        <div>
          <label htmlFor="email" className="label">{t('login.email')}</label>
          <input id="email" type="email" autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
          {errors.email && <p className="mt-1 text-sm text-red-600">{errors.email}</p>}
        </div>

        <div>
          <label htmlFor="password" className="label">{t('login.password')}</label>
          <input id="password" type="password" autoComplete="current-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
          {errors.password && <p className="mt-1 text-sm text-red-600">{errors.password}</p>}
        </div>

        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting ? t('login.submitting') : t('login.submit')}
        </button>
      </form>

      <p className="mt-4 text-center text-xs text-muted">{t('login.note')}</p>
    </div>
  )
}
