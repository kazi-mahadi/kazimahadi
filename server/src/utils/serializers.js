import { LOCALES } from './locale.js'
import { missingLocales } from './translations.js'

export const authorName = (user) =>
    user?.fullName || (user?.email ? user.email.split('@')[0] : 'Kazimahadi Writer')

export const publicBlog = (b, locale, { withContent = false } = {}) => {
    const t = b.translations?.[locale] ?? {}
    return {
        _id: b._id,
        slug: b.slug,
        locale,
        title: t.title ?? '',
        excerpt: t.excerpt ?? '',
        ...(withContent && { content: t.content ?? '' }),
        ...(withContent && { availableLocales: LOCALES.filter((l) => !missingLocales(b.translations).includes(l)) }),
        topic: b.topic?.slug ? { slug: b.topic.slug, name: b.topic.translations?.[locale]?.name ?? '' } : null,
        coverImage: { url: b.coverImage?.url },
        author: { name: authorName(b.author) },
        publishedAt: b.publishedAt || b.createdAt,
        createdAt: b.createdAt
    }
}

export const manageBlog = (b, { withContent = false } = {}) => {
    const translations = {}
    for (const l of LOCALES) {
        const t = b.translations?.[l] ?? {}
        translations[l] = {
            title: t.title ?? '',
            excerpt: t.excerpt ?? '',
            ...(withContent && { content: t.content ?? '' })
        }
    }
    return {
        _id: b._id,
        slug: b.slug,
        status: b.status,
        translations,
        missingLocales: missingLocales(b.translations),
        topic: b.topic?.slug
            ? { _id: b.topic._id, slug: b.topic.slug, names: { bn: b.topic.translations?.bn?.name ?? '', en: b.topic.translations?.en?.name ?? '' } }
            : null,
        coverImage: { url: b.coverImage?.url },
        author: { _id: b.author?._id, name: authorName(b.author), email: b.author?.email },
        publishedAt: b.publishedAt,
        createdAt: b.createdAt,
        updatedAt: b.updatedAt
    }
}

export const publicTopic = (t, locale, blogCount = 0) => ({
    _id: t._id,
    slug: t.slug,
    name: t.translations?.[locale]?.name ?? '',
    description: t.translations?.[locale]?.description ?? '',
    blogCount
})

export const manageTopic = (t, blogCount = 0) => ({
    _id: t._id,
    slug: t.slug,
    translations: {
        bn: { name: t.translations?.bn?.name ?? '', description: t.translations?.bn?.description ?? '' },
        en: { name: t.translations?.en?.name ?? '', description: t.translations?.en?.description ?? '' }
    },
    blogCount,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt
})

export const safeUser = (u) => ({
    _id: u._id,
    fullName: u.fullName,
    email: u.email,
    role: u.role,
    createdAt: u.createdAt
})