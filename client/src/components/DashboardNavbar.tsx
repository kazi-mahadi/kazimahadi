'use client'

import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { useAuth } from '@/context/AuthContext'
import LanguageSwitcher from './LanguageSwitcher'

export default function DashboardNavbar({ onMenu }: { onMenu: () => void }) {
  const t = useTranslations('dashNav')
  const { user, logout } = useAuth()
  const router = useRouter()

  const handleLogout = async () => {
    await logout()
    router.replace('/login')
  }

  return (
    <header className="flex h-16 items-center justify-between gap-3 border-b border-line bg-white px-4 md:px-8">
      <button className="rounded-lg p-2 md:hidden" onClick={onMenu} aria-label={t('openMenu')}>
        <span className="block h-0.5 w-6 bg-ink" />
        <span className="mt-1.5 block h-0.5 w-6 bg-ink" />
        <span className="mt-1.5 block h-0.5 w-6 bg-ink" />
      </button>
      <div className="hidden md:block" />

      <div className="flex items-center gap-3 text-sm sm:gap-4">
        <LanguageSwitcher />
        <Link href="/blogs" className="hidden text-muted hover:text-ink lg:block">
          {t('viewSite')}
        </Link>
        <span className="hidden max-w-45 truncate text-muted lg:block">{user?.email}</span>
        <button onClick={handleLogout} className="btn-outline py-1.5!">
          {t('logout')}
        </button>
      </div>
    </header>
  )
}
