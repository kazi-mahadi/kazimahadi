import { notFound } from 'next/navigation'

// Any unknown URL under /bn or /en renders the localized 404 page.
export default function CatchAll() {
  notFound()
}
