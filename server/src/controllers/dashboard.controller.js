import Blog from "../models/Blog.model.js"
import Users from "../models/Users.model.js"
import ApiResponse from "../helpers/ApiResponse.js"
import AsyncHandler from "../helpers/AsyncHandler.js"
import { manageBlog } from "../utils/serializers.js"
import { cacheGet, cacheSet, keys, TTL } from "../utils/cache.js"

export const getStats = AsyncHandler(async (req, res) => {
    const isAdmin = req.user.role === 'ADMIN'
    const cacheKey = isAdmin ? keys.adminStats() : keys.writerStats(req.user._id.toString())

    const cached = await cacheGet(cacheKey)
    if (cached) return res.status(200).json(new ApiResponse(200, cached, 'stats fetched'))

    const filter = isAdmin ? {} : { author: req.user._id }

    const [totalBlogs, publishedBlogs, draftBlogs, recent, totalWriters] = await Promise.all([
        Blog.countDocuments(filter),
        Blog.countDocuments({ ...filter, status: 'PUBLISHED' }),
        Blog.countDocuments({ ...filter, status: 'DRAFT' }),
        Blog.find(filter)
            .sort({ createdAt: -1 })
            .limit(5)
            .populate('author', 'fullName email')
            .lean(),
        isAdmin ? Users.countDocuments({ role: 'WRITER' }) : null
    ])

    const data = {
        role: req.user.role,
        totalBlogs,
        publishedBlogs,
        draftBlogs,
        recentBlogs: recent.map((b) => manageBlog(b))
    }
    if (isAdmin) data.totalWriters = totalWriters

    await cacheSet(cacheKey, data, TTL.DASHBOARD)

    return res.status(200).json(new ApiResponse(200, data, 'stats fetched'))
})
