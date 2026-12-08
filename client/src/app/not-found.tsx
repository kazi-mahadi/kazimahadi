// Only reached for an unknown language prefix (for example /fr/...). Normal 404s are localized: see [locale]/not-found.tsx
import './globals.css'

export default function GlobalNotFound() {
  return (
    <html lang="bn">
      <body className="flex min-h-screen flex-col items-center justify-center px-6 text-center font-sans">
        <h1 className="font-serif text-4xl font-semibold">404</h1>
        <p className="mt-3 text-muted">পাতা পাওয়া যায়নি · Page not found</p>
        <a href="/bn" className="btn-primary mt-8">বাংলা</a>
        <a href="/en" className="btn-outline mt-3">English</a>
      </body>
    </html>
  )
}
