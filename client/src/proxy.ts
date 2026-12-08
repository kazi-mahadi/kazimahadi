import createMiddleware from 'next-intl/middleware'
import { NextRequest, NextResponse } from 'next/server'
import { routing } from './i18n/routing'

const intl = createMiddleware(routing)
export default function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const hasPrefix = routing.locales.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`))

  if (!hasPrefix) {
    const saved = request.cookies.get('NEXT_LOCALE')?.value
    const locale = routing.locales.find((l) => l === saved) ?? routing.defaultLocale
    const target = new URL(`/${locale}${pathname === '/' ? '' : pathname}${search}`, request.url)
    return NextResponse.redirect(target)
  }

  return intl(request)
}

export const config = {
  matcher: '/((?!api|trpc|_next|_vercel|.*\\..*).*)',
}
