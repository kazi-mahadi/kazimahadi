'use client'

import { useTranslations } from 'next-intl'
import { useEffect } from 'react'
import { usePathname, useRouter } from '@/i18n/navigation'
import { useAuth } from '@/context/AuthContext'
import type { Role } from '@/lib/types'
import Spinner from './Spinner'

export default function ProtectedRoute({ roles, children }: { roles?: Role[]; children: React.ReactNode }) {
  const t = useTranslations('a11y')
  const { user, loading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  const allowed = !!user && (!roles || roles.includes(user.role))

  useEffect(() => {
    if (loading) return
    if (!user) router.replace(`/login?next=${encodeURIComponent(pathname)}`)
    else if (!allowed) router.replace('/dashboard')
  }, [loading, user, allowed, router, pathname])

  if (loading || !allowed) return <Spinner label={t('checkingAccess')} />
  return <>{children}</>
}
