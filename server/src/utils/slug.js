import Blog from '../models/Blog.model.js'

export const slugify = (text) =>
    text
        .toString()
        .normalize('NFKC')
        .toLowerCase()
        .trim()
        .replace(/[^\p{L}\p{N}\p{M}]+/gu, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 80)
        .replace(/-+$/g, '')

export const generateUniqueSlug = async (title, excludeId) => {
    const base = slugify(title) || 'post'
    let slug = base
    let n = 1
    while (await Blog.exists({ slug, ...(excludeId && { _id: { $ne: excludeId } }) })) {
        n += 1
        slug = `${base}-${n}`
    }
    return slug
}
