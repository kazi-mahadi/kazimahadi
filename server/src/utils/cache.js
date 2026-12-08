import redis from '../config/redis.js'

const ready = () => redis.status === 'ready'

export const TTL = { LIST: 120, DETAIL: 300, DASHBOARD: 60 }

export const cacheGet = async (key) => {
    if (!ready()) return null
    try {
        const value = await redis.get(key)
        return value ? JSON.parse(value) : null
    } catch (err) {
        console.error('cache get failed:', err.message)
        return null
    }
}

export const cacheSet = async (key, value, ttl) => {
    if (!ready()) return
    try {
        await redis.set(key, JSON.stringify(value), 'EX', ttl)
    } catch (err) {
        console.error('cache set failed:', err.message)
    }
}

export const cacheDel = async (...keys) => {
    if (!ready() || keys.length === 0) return
    try {
        await redis.del(...keys)
    } catch (err) {
        console.error('cache del failed:', err.message)
    }
}

const LIST_VERSION_KEY = 'blogs:list:version'

export const getListVersion = async () => {
    if (!ready()) return null
    try {
        return (await redis.get(LIST_VERSION_KEY)) || '0'
    } catch {
        return null
    }
}

export const bumpListVersion = async () => {
    if (!ready()) return
    try {
        await redis.incr(LIST_VERSION_KEY)
    } catch (err) {
        console.error('cache version bump failed:', err.message)
    }
}

export const keys = {
    blogList: (locale, version, topic, page, limit) => `blogs:${locale}:list:v${version}:t${topic}:p${page}:l${limit}`,
    topicList: (locale, version) => `topics:${locale}:list:v${version}`,
    blogDetail: (locale, slug) => `blogs:${locale}:detail:${slug}`,
    adminStats: () => 'dashboard:v2:admin',
    writerStats: (userId) => `dashboard:v2:writer:${userId}`
}