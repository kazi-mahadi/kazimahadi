import mongoose from 'mongoose'
import { LOCALES } from '../utils/locale.js'
import { FIELDS } from '../utils/translations.js'

const localeFields = () => ({
    title: { type: String, trim: true, maxlength: 150, default: '' },
    excerpt: { type: String, trim: true, maxlength: 300, default: '' },
    content: { type: String, trim: true, maxlength: 50000, default: '' }
})

const blogSchema = new mongoose.Schema({
    translations: {
        bn: localeFields(),
        en: localeFields()
    },
    slug: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    coverImage: {
        url: { type: String, required: true },
        publicId: { type: String, required: true }
    },
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Users',
        required: true,
        index: true
    },
    topic: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Topic',
        required: true,
        index: true
    },
    status: {
        type: String,
        enum: ['DRAFT', 'PUBLISHED'],
        default: 'DRAFT',
        index: true
    },
    publishedAt: {
        type: Date
    }
}, { timestamps: true })

blogSchema.index({ status: 1, publishedAt: -1, createdAt: -1 })
blogSchema.index({ status: 1, topic: 1, publishedAt: -1, createdAt: -1 })
blogSchema.pre('validate', function () {
    if (this.status !== 'PUBLISHED') return
    for (const locale of LOCALES) {
        for (const field of FIELDS) {
            if (!this.translations?.[locale]?.[field]?.trim()) {
                this.invalidate(`translations.${locale}.${field}`, 'required to publish')
            }
        }
    }
})

const Blog = mongoose.model('Blog', blogSchema)
export default Blog