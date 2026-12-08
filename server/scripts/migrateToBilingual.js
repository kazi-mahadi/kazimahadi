// Moves OLD blogs  { title, excerpt, content }  to the NEW bilingual shape
//   { translations: { bn: {...}, en: {...} } }
//
// Usage (from the server folder):
//   npm run migrate:bilingual -- --dry-run          # only prints what WOULD happen
//   npm run migrate:bilingual                       # does it (language auto-detected per blog)
//   npm run migrate:bilingual -- --lang=bn          # treat ALL old blogs as Bangla  (or --lang=en)
//
// What it does for every old blog:
//   - the original text is kept untouched in ONE language (never translated, never deleted)
//   - the other language is left empty, so the blog is reported as "missing translation"
//   - a PUBLISHED blog is switched to DRAFT, because a blog needs BOTH languages to be published
//     (the writer adds the missing language in the edit form, then publishes again)
//   - old fields title / excerpt / content are removed only AFTER the new data is written in the same update
// Safe to run twice: blogs that already have `translations` are skipped.
// Take a backup first:  mongodump --db kazimahadi --out backup-before-bilingual
import dotenv from 'dotenv'
dotenv.config()
import mongoose from 'mongoose'
import Redis from 'ioredis'

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const langArg = args.find((a) => a.startsWith('--lang='))?.split('=')[1] ?? 'auto'
if (!['auto', 'bn', 'en'].includes(langArg)) {
    console.error('--lang must be auto, bn or en')
    process.exit(1)
}

// Bangla block = U+0980..U+09FF. More than 30% Bangla letters -> Bangla, otherwise English.
const detect = (text) => {
    const letters = text.match(/\p{L}/gu)?.length ?? 0
    if (!letters) return 'en'
    const bn = text.match(/[\u0980-\u09FF]/g)?.length ?? 0
    return bn / letters > 0.3 ? 'bn' : 'en'
}

const clearRedis = async () => {
    if (!process.env.REDIS_URL) return console.log('REDIS_URL not set: skipped cache cleanup')
    const prefix = process.env.REDIS_PREFIX || 'kazimahadi'
    const redis = new Redis(process.env.REDIS_URL, { lazyConnect: true, maxRetriesPerRequest: 1, retryStrategy: () => null })
    try {
        await redis.connect()
        let removed = 0
        for (const pattern of [`${prefix}:blogs:*`, `${prefix}:dashboard:*`]) {
            const stream = redis.scanStream({ match: pattern, count: 200 })
            for await (const batch of stream) {
                if (batch.length) removed += await redis.del(...batch)
            }
        }
        console.log(`Redis: removed ${removed} cached entries`)
    } catch (err) {
        console.log(`Redis cleanup skipped (${err.message}). Restart the API or wait a few minutes for caches to expire.`)
    } finally {
        redis.disconnect()
    }
}

try {
    await mongoose.connect(`${process.env.MONGODB_URL}/kazimahadi`)
    const blogs = mongoose.connection.collection('blogs')

    const legacy = await blogs.find({ translations: { $exists: false } }).toArray()
    console.log(`${dryRun ? '[DRY RUN] ' : ''}Old-format blogs found: ${legacy.length}\n`)

    let migrated = 0
    let demoted = 0
    for (const b of legacy) {
        const text = {
            title: typeof b.title === 'string' ? b.title.trim() : '',
            excerpt: typeof b.excerpt === 'string' ? b.excerpt.trim() : '',
            content: typeof b.content === 'string' ? b.content.trim() : '',
        }
        const lang = langArg === 'auto' ? detect(`${text.title} ${text.excerpt} ${text.content}`) : langArg
        const other = lang === 'bn' ? 'en' : 'bn'
        const wasPublished = b.status === 'PUBLISHED'

        console.log(
            `- ${b.slug}  ->  kept as ${lang.toUpperCase()}, missing ${other.toUpperCase()}` +
            (wasPublished ? '  (was PUBLISHED, now DRAFT until both languages exist)' : '')
        )

        if (!dryRun) {
            const result = await blogs.updateOne(
                { _id: b._id, translations: { $exists: false } },
                {
                    $set: {
                        translations: { [lang]: text, [other]: { title: '', excerpt: '', content: '' } },
                        ...(wasPublished && { status: 'DRAFT' }),
                    },
                    $unset: { title: '', excerpt: '', content: '' },
                }
            )
            if (result.modifiedCount === 1) migrated++
        }
        if (wasPublished) demoted++
    }

    console.log(
        `\n${dryRun ? 'Would migrate' : 'Migrated'}: ${dryRun ? legacy.length : migrated} blog(s). ` +
        `${dryRun ? 'Would move' : 'Moved'} to DRAFT: ${demoted}.`
    )
    if (!dryRun && legacy.length) await clearRedis()
    if (dryRun) console.log('Nothing was changed. Run again without --dry-run to apply.')
} catch (err) {
    console.error('Migration failed:', err.message)
    process.exitCode = 1
} finally {
    await mongoose.disconnect()
}
