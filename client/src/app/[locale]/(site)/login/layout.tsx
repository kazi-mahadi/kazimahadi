import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { alternatesFor } from '@/lib/seo'
import type { Locale } from '@/lib/types'

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'meta' })
  return { title: t('loginTitle'), alternates: alternatesFor(locale, '/login') }
}

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children
}
