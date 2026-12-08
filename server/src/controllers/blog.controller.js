import mongoose from "mongoose"
import Blog from "../models/Blog.model.js"
import Topic from "../models/Topic.model.js"
import ApiErrors from "../helpers/ApiErrors.js"
import ApiResponse from "../helpers/ApiResponse.js"
import AsyncHandler from "../helpers/AsyncHandler.js"
import uploadToCloudinary from "../utils/uploadToCloudinary.js"
import deleteFromCloudinary from "../utils/deleteFromCloudinary.js"
import { generateUniqueSlug, slugify } from "../utils/slug.js"
import { publicBlog, manageBlog } from "../utils/serializers.js"
import { LOCALES, parseLocale } from "../utils/locale.js"
import { publicFilter } from "../utils/blogFilters.js"
import { readIncoming, mergeTranslations, validateTranslations, slugSource } from "../utils/translations.js"
import { cacheGet, cacheSet, cacheDel, getListVersion, bumpListVersion, keys, TTL } from "../utils/cache.js"

const IMAGE_FOLDER = 'kazimahadi/blogs'



const parsePaging = (query, defaultLimit) => {
    const page = Math.max(parseInt(query.page) || 1, 1)
    const limit = Math.min(Math.max(parseInt(query.limit) || defaultLimit, 1), 50)
    return { page, limit }
}

const paginationMeta = (page, limit, total) => ({
    page, limit, total, totalPages: Math.max(Math.ceil(total / limit), 1)
})

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const validStatus = (status) => {
    if (status !== undefined && !['DRAFT', 'PUBLISHED'].includes(status)) {
        throw new ApiErrors(400, 'unvalid value', [{ path: 'status', msg: 'Status must be DRAFT or PUBLISHED', code: 'status' }])
    }
}

const invalidateBlogCache = async ({ slugs = [], authorId }) => {
    const unique = [...new Set(slugs.filter(Boolean))]
    await cacheDel(
        ...unique.flatMap((slug) => LOCALES.map((locale) => keys.blogDetail(locale, slug))),
        keys.adminStats(),
        ...(authorId ? [keys.writerStats(authorId.toString())] : [])
    )
    await bumpListVersion()
}

const TOPIC_SLUG_RE = /^[\p{L}\p{N}\p{M}-]{1,80}$/u

const topicProblem = async (value) => {
    if (typeof value !== 'string' || !value.trim()) return { path: 'topic', code: 'topic_required', msg: 'Topic is required' }
    if (!mongoose.isValidObjectId(value) || !(await Topic.exists({ _id: value }))) {
        return { path: 'topic', code: 'topic_not_found', msg: 'Topic not found' }
    }
    return null
}

const uploadCover = async (file) => {
    try {
        const result = await uploadToCloudinary(file.buffer, IMAGE_FOLDER)
        return { url: result.secure_url, publicId: result.public_id }
    } catch (err) {
        console.error('Cloudinary upload failed:', err.message)
        throw new ApiErrors(502, 'Image upload failed, please try again')
    }
}


const saveBlog = async (blog) => {
    for (let i = 0; i < 3; i++) {
        try {
            return await blog.save()
        } catch (err) {
            if (err.code === 11000 && err.keyPattern?.slug) {
                blog.slug = `${slugify(slugSource(blog.toObject().translations)) || 'post'}-${Math.random().toString(36).slice(2, 6)}`
                continue
            }
            throw err
        }
    }
    throw new ApiErrors(409, 'Could not generate a unique URL, please try again')
}


const getOwnedBlog = async (id, user) => {
    if (!mongoose.isValidObjectId(id)) throw new ApiErrors(404, 'Blog not found')
    const blog = await Blog.findById(id)
    if (!blog) throw new ApiErrors(404, 'Blog not found')
    if (user.role !== 'ADMIN' && !blog.author.equals(user._id)) {
        throw new ApiErrors(403, 'You can only modify your own blogs')
    }
    return blog
}


export const getPublishedBlogs = AsyncHandler(async (req, res) => {
    const locale = parseLocale(req.query.locale)
    const { page, limit } = parsePaging(req.query, 9)
    const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 60) : ''
    const topicSlug = typeof req.query.topic === 'string' ? req.query.topic.trim() : ''
    if (topicSlug && !TOPIC_SLUG_RE.test(topicSlug)) throw new ApiErrors(404, 'Topic not found')
    
    let cacheKey = null
    if (!search) {
        const version = await getListVersion()
        if (version !== null) {
            cacheKey = keys.blogList(locale, version, topicSlug || 'all', page, limit)
            const cached = await cacheGet(cacheKey)
            if (cached) return res.status(200).json(new ApiResponse(200, cached, 'blogs fetched'))
        }
    }
    
    let topic = null
    if (topicSlug) {
        topic = await Topic.findOne({ slug: topicSlug }).select(`slug translations.${locale}`).lean()
        if (!topic) throw new ApiErrors(404, 'Topic not found')
    }

    const filter = publicFilter(locale)
    if (topic) filter.topic = topic._id
    if (search) {
        
        const rx = new RegExp(escapeRegex(search), 'i')
        const topicIds = await Topic.distinct('_id', { [`translations.${locale}.name`]: rx })
        filter.$or = [
            { [`translations.${locale}.title`]: rx },
            { [`translations.${locale}.excerpt`]: rx },
            ...(topicIds.length ? [{ topic: { $in: topicIds } }] : []),
        ]
    }

    const [blogs, total] = await Promise.all([
        Blog.find(filter)
            .select(`slug topic coverImage author publishedAt createdAt translations.${locale}.title translations.${locale}.excerpt`)
            .sort({ publishedAt: -1, createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .populate('author', 'fullName email')
            .populate('topic', `slug translations.${locale}.name`)
            .lean(),
        Blog.countDocuments(filter)
    ])

    const data = {
        blogs: blogs.map((b) => publicBlog(b, locale)),
        pagination: paginationMeta(page, limit, total),
        topic: topic ? { slug: topic.slug, name: topic.translations?.[locale]?.name ?? '', description: topic.translations?.[locale]?.description ?? '' } : null,
    }
    if (cacheKey) await cacheSet(cacheKey, data, TTL.LIST)

    return res.status(200).json(new ApiResponse(200, data, 'blogs fetched'))
})

export const getPublishedBlogBySlug = AsyncHandler(async (req, res) => {
    const locale = parseLocale(req.query.locale)
    const { slug } = req.params
    if (!slug || slug.length > 200) throw new ApiErrors(404, 'Blog not found')

    const cacheKey = keys.blogDetail(locale, slug)
    const cached = await cacheGet(cacheKey)
    if (cached) return res.status(200).json(new ApiResponse(200, cached, 'blog fetched'))

    
    const blog = await Blog.findOne({ slug, ...publicFilter(locale) })
        .populate('author', 'fullName email')
        .lean()
    if (!blog) throw new ApiErrors(404, 'Blog not found')

    const data = publicBlog(blog, locale, { withContent: true })
    await cacheSet(cacheKey, data, TTL.DETAIL)

    return res.status(200).json(new ApiResponse(200, data, 'blog fetched'))
})

export const getManageBlogs = AsyncHandler(async (req, res) => {
    const { page, limit } = parsePaging(req.query, 10)
    const filter = req.user.role === 'ADMIN' ? {} : { author: req.user._id }
    
    if (req.user.role === 'ADMIN' && typeof req.query.author === 'string' && mongoose.isValidObjectId(req.query.author)) {
        filter.author = req.query.author
    }

    
    const [blogs, total] = await Promise.all([
        Blog.find(filter)
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .populate('author', 'fullName email')
            .populate('topic', 'slug translations.bn.name translations.en.name')
            .lean(),
        Blog.countDocuments(filter)
    ])

    return res.status(200).json(
        new ApiResponse(200, { blogs: blogs.map((b) => manageBlog(b)), pagination: paginationMeta(page, limit, total) }, 'blogs fetched')
    )
})

export const getManageBlogById = AsyncHandler(async (req, res) => {
    const blog = await getOwnedBlog(req.params.id, req.user)
    await blog.populate('author', 'fullName email')
    await blog.populate('topic', 'slug translations.bn.name translations.en.name')
    return res.status(200).json(new ApiResponse(200, manageBlog(blog.toObject(), { withContent: true }), 'blog fetched'))
})

export const createBlog = AsyncHandler(async (req, res) => {
    const { status = 'DRAFT' } = req.body || {}
    validStatus(status)

    const { incoming, errors: shapeErrors } = readIncoming(req.body)
    if (shapeErrors.length) throw new ApiErrors(400, 'unvalid value', shapeErrors)

    const translations = mergeTranslations({}, incoming)
    const errors = validateTranslations(translations, status)
    const topicError = await topicProblem(req.body?.topic) 
    if (topicError) errors.push(topicError)
    if (errors.length) throw new ApiErrors(400, 'unvalid value', errors)

    if (!req.file) throw new ApiErrors(400, 'Cover image is required')

    const coverImage = await uploadCover(req.file)

    let blog
    try {
        blog = new Blog({
            translations,
            status,
            topic: req.body.topic,
            coverImage,
            author: req.user._id, 
            slug: await generateUniqueSlug(slugSource(translations)),
            publishedAt: status === 'PUBLISHED' ? new Date() : undefined
        })
        await saveBlog(blog)
    } catch (err) {
        await deleteFromCloudinary(coverImage.publicId)
        throw err
    }

    await invalidateBlogCache({ slugs: [blog.slug], authorId: blog.author })

    return res.status(201).json(new ApiResponse(201, { _id: blog._id, slug: blog.slug, status: blog.status }, 'blog created'))
})

export const updateBlog = AsyncHandler(async (req, res) => {
    const blog = await getOwnedBlog(req.params.id, req.user)
    const oldSlug = blog.slug
    const oldImageId = blog.coverImage?.publicId

    const { status } = req.body || {}
    validStatus(status)

    const { incoming, errors: shapeErrors } = readIncoming(req.body)
    if (shapeErrors.length) throw new ApiErrors(400, 'unvalid value', shapeErrors)

    const existing = blog.toObject().translations
    const translations = mergeTranslations(existing, incoming)
    const nextStatus = status ?? blog.status
    const errors = validateTranslations(translations, nextStatus)

    const newTopic = req.body?.topic
    const topicError = newTopic !== undefined ? await topicProblem(newTopic) : (blog.topic ? null : await topicProblem(undefined))
    if (topicError) errors.push(topicError)
    if (errors.length) throw new ApiErrors(400, 'unvalid value', errors)

    const before = slugSource(existing)
    const after = slugSource(translations)
    if (after && after !== before) blog.slug = await generateUniqueSlug(after, blog._id)

    blog.set('translations', translations)
    if (newTopic !== undefined) blog.topic = newTopic
    if (status !== undefined) {
        blog.status = status
        if (status === 'PUBLISHED' && !blog.publishedAt) blog.publishedAt = new Date()
    }

    let newImage = null
    if (req.file) {
        newImage = await uploadCover(req.file)
        blog.coverImage = newImage
    }

    try {
        await saveBlog(blog)
    } catch (err) {
        if (newImage) await deleteFromCloudinary(newImage.publicId)
        throw err
    }

    if (newImage && oldImageId) await deleteFromCloudinary(oldImageId)

    await invalidateBlogCache({ slugs: [oldSlug, blog.slug], authorId: blog.author })

    return res.status(200).json(new ApiResponse(200, { _id: blog._id, slug: blog.slug, status: blog.status }, 'blog updated'))
})

export const deleteBlog = AsyncHandler(async (req, res) => {
    const blog = await getOwnedBlog(req.params.id, req.user)

    await blog.deleteOne()
    await deleteFromCloudinary(blog.coverImage?.publicId)
    await invalidateBlogCache({ slugs: [blog.slug], authorId: blog.author })

    return res.status(200).json(new ApiResponse(200, {}, 'blog deleted'))
})