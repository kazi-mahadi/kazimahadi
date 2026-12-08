import type { PublicBlog } from '@/lib/types'
import BlogCard from './BlogCard'

export default function BlogList({ blogs, emptyMessage }: { blogs: PublicBlog[]; emptyMessage: string }) {
  if (blogs.length === 0) {
    return <p className="rounded-2xl border border-dashed border-line py-16 text-center text-muted">{emptyMessage}</p>
  }
  return (
    <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
      {blogs.map((b) => (
        <BlogCard key={b._id} blog={b} />
      ))}
    </div>
  )
}
