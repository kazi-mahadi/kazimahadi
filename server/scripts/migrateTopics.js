import dotenv from 'dotenv'
dotenv.config()
import mongoose from 'mongoose'
import Redis from 'ioredis'
import Topic from '../src/models/Topic.model.js'

const dryRun = process.argv.includes('--dry-run')

const clearRedis = async () => {
    if (!process.env.REDIS_URL) return
    const prefix = process.env.REDIS_PREFIX || 'kazimahadi'
    const redis = new Redis(process.env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1, retryStrategy: () => null })
    try {
        await redis.connect()
        let removed = 0
        for (const pattern of [`${prefix}:blogs:*`, `${prefix}:topics:*`, `${prefix}:dashboard:*`]) {
            for await (const batch of redis.scanStream({ match: pattern, count: 200 })) {
                if (batch.length) removed += await redis.del(...batch)
            }
        }
        console.log(`Redis: cleared ${removed} cached entries`)
    } catch (err) {
        console.log(`Redis cleanup skipped (${err.message}). Caches refresh by themselves within a few minutes.`)
    } finally {
        redis.disconnect()
    }
}

try {
    await mongoose.connect(`${process.env.MONGODB_URL}/kazimahadi`)
    const blogs = mongoose.connection.collection('blogs') // raw collection: works for old documents too

    const withoutTopic = { $or: [{ topic: { $exists: false } }, { topic: null }] }
    const count = await blogs.countDocuments(withoutTopic)
    console.log(`${dryRun ? '[DRY RUN] ' : ''}Blogs without a topic: ${count}`)

    if (count === 0) {
        console.log('Nothing to do.')
    } else {
        let general = await Topic.findOne({ slug: 'general' })
        if (!general && !dryRun) {
            general = await Topic.create({
                slug: 'general',
                translations: {
                    bn: { name: 'সাধারণ', description: 'বিভিন্ন বিষয়ের লেখা।' },
                    en: { name: 'General', description: 'Posts on a variety of subjects.' },
                },
            })
            console.log('Created topic "General" / "সাধারণ"')
        } else if (!general) {
            console.log('Would create topic "General" / "সাধারণ"')
        }

        if (!dryRun) {
            const result = await blogs.updateMany(withoutTopic, { $set: { topic: general._id } })
            console.log(`Blogs updated: ${result.modifiedCount}`)
            await clearRedis()
        } else {
            console.log(`Would assign ${count} blog(s) to "General". Nothing was changed.`)
        }
    }
} catch (err) {
    console.error('Migration failed:', err.message)
    process.exitCode = 1
} finally {
    await mongoose.disconnect()
}