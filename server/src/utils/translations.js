import { LOCALES } from './locale.js'

export const FIELDS = ['title', 'excerpt', 'content']
export const LIMITS = {
    title: { min: 3, max: 150 },
    excerpt: { min: 10, max: 300 },
    content: { min: 20, max: 50000 },
}

const emptyLocale = () => ({ title: '', excerpt: '', content: '' })

export const isComplete = (t) => FIELDS.every((f) => typeof t?.[f] === 'string' && t[f].trim().length > 0)

export const missingLocales = (translations) => LOCALES.filter((l) => !isComplete(translations?.[l]))

// Slug is shared by both languages. English title is preferred (clean URLs), Bangla is the fallback.
export const slugSource = (translations) => translations?.en?.title?.trim() || translations?.bn?.title?.trim() || ''

export const readIncoming = (body) => {
    const incoming = {}
    const errors = []
    const t = body?.translations
    if (t === undefined) return { incoming, errors }
    if (typeof t !== 'object' || t === null || Array.isArray(t)) {
        return { incoming, errors: [{ path: 'translations', msg: 'translations must be an object', code: 'type' }] }
    }
    for (const locale of LOCALES) {
        if (!Object.hasOwn(t, locale)) continue
        const l = t[locale]
        if (typeof l !== 'object' || l === null || Array.isArray(l)) {
            errors.push({ path: `translations.${locale}`, msg: `translations.${locale} must be an object`, code: 'type' })
            continue
        }
        for (const f of FIELDS) {
            if (!Object.hasOwn(l, f)) continue
            if (typeof l[f] !== 'string') {
                errors.push({ path: `translations.${locale}.${f}`, msg: `${f} must be text`, code: 'type' })
                continue
            }
            incoming[locale] ??= {}
            incoming[locale][f] = l[f].trim()
        }
    }
    return { incoming, errors }
}

export const mergeTranslations = (existing, incoming) => {
    const out = {}
    for (const locale of LOCALES) {
        out[locale] = { ...emptyLocale(), ...(existing?.[locale] ?? {}), ...(incoming?.[locale] ?? {}) }
    }
    return out
}

const LABEL = { bn: 'Bangla', en: 'English' }

export const validateTranslations = (translations, status) => {
    const errors = []
    for (const locale of LOCALES) {
        for (const f of FIELDS) {
            const value = translations[locale][f]
            const path = `translations.${locale}.${f}`
            const { min, max } = LIMITS[f]
            if (value.length === 0) {
                if (status === 'PUBLISHED') {
                    errors.push({ path, code: 'required', msg: `${LABEL[locale]} ${f} is required to publish` })
                }
            } else if (value.length < min || value.length > max) {
                errors.push({ path, code: 'length', msg: `${LABEL[locale]} ${f} must be ${min}-${max} characters` })
            }
        }
    }
    if (!translations.bn.title && !translations.en.title) {
        errors.push({ path: 'translations', code: 'title_required', msg: 'At least one title (Bangla or English) is required' })
    }
    return errors
}
