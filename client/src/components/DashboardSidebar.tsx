'use client'

import { useTranslations } from 'next-intl'
import { Link, usePathname } from '@/i18n/navigation'
import { useAuth } from '@/context/AuthContext'

export default function DashboardSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useTranslations('sidebar')
  const { user } = useAuth()
  const pathname = usePathname()

  const items = [
    { href: '/dashboard', label: t('overview') },
    { href: '/dashboard/blogs', label: t('manageBlogs') },
    { href: '/dashboard/blogs/new', label: t('addBlog') },
    ...(user?.role === 'ADMIN'
      ? [
          { href: '/dashboard/topics', label: t('manageTopics') },
          { href: '/dashboard/writers', label: t('manageWriters') },
        ]
      : []),
  ]

  // "Manage Blogs" also stays highlighted on /dashboard/blogs/<id>/edit
  const isActive = (href: string) =>
    pathname === href || (href === '/dashboard/blogs' && /^\/dashboard\/blogs\/[^/]+\/edit$/.test(pathname))

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={onClose} />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform border-r border-line bg-white p-5 transition-transform md:static md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <Link href="/" className="font-serif text-2xl font-semibold">
          Kazimahadi<span className="text-accent">.</span>
        </Link>
        <p className="mt-1 text-xs uppercase tracking-wider text-muted">{user?.role === 'ADMIN' ? t('panelAdmin') : t('panelWriter')}</p>

        <nav className="mt-8 space-y-1">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={`block rounded-xl px-4 py-2.5 text-sm font-medium transition ${isActive(item.href) ? 'bg-accent text-white' : 'text-muted hover:bg-paper hover:text-ink'}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
    </>
  )
}