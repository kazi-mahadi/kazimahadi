export const publicFilter = (locale) => ({
    status: 'PUBLISHED',
    [`translations.${locale}.title`]: { $gt: '' },
    [`translations.${locale}.excerpt`]: { $gt: '' },
    [`translations.${locale}.content`]: { $gt: '' },
})