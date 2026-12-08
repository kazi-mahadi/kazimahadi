import ApiErrors from '../helpers/ApiErrors.js'

export const LOCALES = ['bn', 'en']
export const DEFAULT_LOCALE = 'bn'

export const parseLocale = (value) => {
    if (value === undefined) return DEFAULT_LOCALE
    if (typeof value === 'string' && LOCALES.includes(value)) return value
    throw new ApiErrors(400, 'Invalid locale', [{ path: 'locale', msg: 'locale must be "bn" or "en"', code: 'locale' }])
}
