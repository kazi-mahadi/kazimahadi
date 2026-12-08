'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { Link } from '@/i18n/navigation'
import { useAuth } from '@/context/AuthContext'
import LanguageSwitcher from './LanguageSwitcher'

export default function Navbar() {
  const t = useTranslations('nav')
  const { user, loading } = useAuth()
  const [open, setOpen] = useState(false)

  const links = [
    { href: '/', label: t('home') },
    { href: '/blogs', label: t('blogs') },
  ]

  const authLink = loading ? null : user ? { href: '/dashboard', label: t('dashboard') } : { href: '/login', label: t('login') }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/90 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="font-serif text-2xl font-semibold tracking-tight">
          Kazimahadi<span className="text-accent">.</span>
        </Link>

        <div className="hidden items-center gap-6 text-sm md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="text-muted transition hover:text-ink">
              {l.label}
            </Link>
          ))}
          <LanguageSwitcher />
          {authLink ? (
            <Link href={authLink.href} className="btn-primary">
              {authLink.label}
            </Link>
          ) : (
            <span className="inline-block h-10 w-24" />
          )}
        </div>

        <button className="rounded-lg p-2 md:hidden" aria-label={t('toggleMenu')} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <span className="block h-0.5 w-6 bg-ink" />
          <span className="mt-1.5 block h-0.5 w-6 bg-ink" />
          <span className="mt-1.5 block h-0.5 w-6 bg-ink" />
        </button>
      </nav>

      {open && (
        <div className="border-t border-line bg-paper px-4 pb-4 md:hidden">
          {[...links, ...(authLink ? [authLink] : [])].map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="block py-3 text-sm font-medium">
              {l.label}
            </Link>
          ))}
          <div className="pt-2">
            <LanguageSwitcher />
          </div>
        </div>
      )}
    </header>
  )
}
