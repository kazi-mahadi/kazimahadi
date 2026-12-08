import mongoose from 'mongoose'

const localeFields = () => ({
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    description: { type: String, trim: true, maxlength: 300, default: '' }
})

const topicSchema = new mongoose.Schema({
    translations: {
        bn: localeFields(),
        en: localeFields()
    },
    slug: {
        type: String,
        required: true,
        unique: true,
        trim: true
    }
}, { timestamps: true })

const caseInsensitiveUnique = { unique: true, collation: { locale: 'en', strength: 2 } }
topicSchema.index({ 'translations.bn.name': 1 }, caseInsensitiveUnique)
topicSchema.index({ 'translations.en.name': 1 }, caseInsensitiveUnique)

const Topic = mongoose.model('Topic', topicSchema)
export default Topic