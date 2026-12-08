import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import DashboardShell from '@/components/DashboardShell'
import type { Locale } from '@/lib/types'

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'meta' })
  return { title: t('dashboardTitle'), robots: { index: false, follow: false } }
}

export default async function DashboardLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params
  setRequestLocale(locale)
  return <DashboardShell>{children}</DashboardShell>
}
