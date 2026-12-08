import mongoose from "mongoose"
import Topic from "../models/Topic.model.js"
import Blog from "../models/Blog.model.js"
import ApiErrors from "../helpers/ApiErrors.js"
import ApiResponse from "../helpers/ApiResponse.js"
import AsyncHandler from "../helpers/AsyncHandler.js"
import { slugify } from "../utils/slug.js"
import { LOCALES, parseLocale } from "../utils/locale.js"
import { publicFilter } from "../utils/blogFilters.js"
import { publicTopic, manageTopic } from "../utils/serializers.js"
import { cacheGet, cacheSet, getListVersion, bumpListVersion, keys, TTL } from "../utils/cache.js"

const NAME = { min: 2, max: 60 }
const DESCRIPTION_MAX = 300
const CASE_INSENSITIVE = { locale: 'en', strength: 2 }
const LABEL = { bn: 'Bangla', en: 'English' }

const readIncoming = (body) => {
    const incoming = {}
    const errors = []
    const t = body?.translations
    if (t === undefined) return { incoming, errors }
    if (typeof t !== 'object' || t === null || Array.isArray(t)) {
        return { incoming, errors: [{ path: 'translations', code: 'type', msg: 'translations must be an object' }] }
    }
    for (const locale of LOCALES) {
        if (!Object.hasOwn(t, locale)) continue
        const l = t[locale]
        if (typeof l !== 'object' || l === null || Array.isArray(l)) {
            errors.push({ path: `translations.${locale}`, code: 'type', msg: `translations.${locale} must be an object` })
            continue
        }
        for (const f of ['name', 'description']) {
            if (!Object.hasOwn(l, f)) continue
            if (typeof l[f] !== 'string') {
                errors.push({ path: `translations.${locale}.${f}`, code: 'type', msg: `${f} must be text` })
                continue
            }
            incoming[locale] ??= {}
            incoming[locale][f] = l[f].trim()
        }
    }
    return { incoming, errors }
}

const merge = (existing, incoming) => {
    const out = {}
    for (const locale of LOCALES) {
        out[locale] = { name: '', description: '', ...(existing?.[locale] ?? {}), ...(incoming?.[locale] ?? {}) }
    }
    return out
}

const validate = (t) => {
    const errors = []
    for (const locale of LOCALES) {
        const { name, description } = t[locale]
        const path = `translations.${locale}`
        if (!name) errors.push({ path: `${path}.name`, code: 'required', msg: `${LABEL[locale]} name is required` })
        else if (name.length < NAME.min || name.length > NAME.max) {
            errors.push({ path: `${path}.name`, code: 'length', msg: `${LABEL[locale]} name must be ${NAME.min}-${NAME.max} characters` })
        }
        if (description.length > DESCRIPTION_MAX) {
            errors.push({ path: `${path}.description`, code: 'length', msg: `${LABEL[locale]} description must be at most ${DESCRIPTION_MAX} characters` })
        }
    }
    return errors
}

const assertNamesFree = async (t, excludeId) => {
    const duplicates = []
    for (const locale of LOCALES) {
        const found = await Topic.findOne({
            [`translations.${locale}.name`]: t[locale].name,
            ...(excludeId && { _id: { $ne: excludeId } }),
        }).collation(CASE_INSENSITIVE).select('_id')
        if (found) duplicates.push({ path: `translations.${locale}.name`, code: 'duplicate', msg: `${LABEL[locale]} name already exists` })
    }
    if (duplicates.length) throw new ApiErrors(409, 'A topic with this name already exists', duplicates)
}

const generateUniqueSlug = async (base) => {
    const root = slugify(base) || 'topic'
    let slug = root
    let n = 1
    while (await Topic.exists({ slug })) {
        n += 1
        slug = `${root}-${n}`
    }
    return slug
}

const getTopicOr404 = async (id) => {
    if (!mongoose.isValidObjectId(id)) throw new ApiErrors(404, 'Topic not found')
    const topic = await Topic.findById(id)
    if (!topic) throw new ApiErrors(404, 'Topic not found')
    return topic
}

const duplicateKeyToConflict = (err) => {
    if (err.code === 11000) throw new ApiErrors(409, 'A topic with this name already exists')
    throw err
}

export const getTopics = AsyncHandler(async (req, res) => {
    const locale = parseLocale(req.query.locale)

    // the blog-list version also changes when a topic is created, renamed or deleted
    const version = await getListVersion()
    const cacheKey = version !== null ? keys.topicList(locale, version) : null
    if (cacheKey) {
        const cached = await cacheGet(cacheKey)
        if (cached) return res.status(200).json(new ApiResponse(200, cached, 'topics fetched'))
    }

    const [topics, counts] = await Promise.all([
        Topic.find().select(`slug translations.${locale}`).lean(),
        Blog.aggregate([{ $match: publicFilter(locale) }, { $group: { _id: '$topic', count: { $sum: 1 } } }]),
    ])
    const countById = new Map(counts.map((c) => [String(c._id), c.count]))

    const data = topics
        .map((t) => publicTopic(t, locale, countById.get(String(t._id)) ?? 0))
        .sort((a, b) => a.name.localeCompare(b.name, locale))

    if (cacheKey) await cacheSet(cacheKey, data, TTL.LIST)
    return res.status(200).json(new ApiResponse(200, data, 'topics fetched'))
})

export const getManageTopics = AsyncHandler(async (req, res) => {
    const [topics, counts] = await Promise.all([
        Topic.find().sort({ createdAt: -1 }).lean(),
        Blog.aggregate([{ $group: { _id: '$topic', count: { $sum: 1 } } }]),
    ])
    const countById = new Map(counts.map((c) => [String(c._id), c.count]))
    const data = topics.map((t) => manageTopic(t, countById.get(String(t._id)) ?? 0))
    return res.status(200).json(new ApiResponse(200, data, 'topics fetched'))
})

export const createTopic = AsyncHandler(async (req, res) => {
    const { incoming, errors: shapeErrors } = readIncoming(req.body)
    if (shapeErrors.length) throw new ApiErrors(400, 'unvalid value', shapeErrors)

    const translations = merge({}, incoming)
    const errors = validate(translations)
    if (errors.length) throw new ApiErrors(400, 'unvalid value', errors)

    await assertNamesFree(translations)

    const slug = await generateUniqueSlug(translations.en.name || translations.bn.name)

    let topic
    try {
        topic = await Topic.create({ translations, slug })
    } catch (err) {
        duplicateKeyToConflict(err)
    }

    await bumpListVersion()
    return res.status(201).json(new ApiResponse(201, manageTopic(topic.toObject(), 0), 'topic created'))
})

export const updateTopic = AsyncHandler(async (req, res) => {
    const topic = await getTopicOr404(req.params.id)

    const { incoming, errors: shapeErrors } = readIncoming(req.body)
    if (shapeErrors.length) throw new ApiErrors(400, 'unvalid value', shapeErrors)

    const translations = merge(topic.toObject().translations, incoming)
    const errors = validate(translations)
    if (errors.length) throw new ApiErrors(400, 'unvalid value', errors)

    await assertNamesFree(translations, topic._id)

    topic.set('translations', translations)
    try {
        await topic.save()
    } catch (err) {
        duplicateKeyToConflict(err)
    }

    await bumpListVersion()
    const blogCount = await Blog.countDocuments({ topic: topic._id })
    return res.status(200).json(new ApiResponse(200, manageTopic(topic.toObject(), blogCount), 'topic updated'))
})

// A topic that still has blogs (published OR draft) cannot be deleted, so no blog is ever left pointing at a missing topic.
export const deleteTopic = AsyncHandler(async (req, res) => {
    const topic = await getTopicOr404(req.params.id)

    const blogCount = await Blog.countDocuments({ topic: topic._id })
    if (blogCount > 0) {
        throw new ApiErrors(409, 'This topic still has blogs and cannot be deleted', [{ path: 'topic', code: 'in_use', count: blogCount, msg: `${blogCount} blog(s) use this topic` }])
    }

    await topic.deleteOne()
    await bumpListVersion()
    return res.status(200).json(new ApiResponse(200, {}, 'topic deleted'))
})