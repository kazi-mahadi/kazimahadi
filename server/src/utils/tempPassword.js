import crypto from 'crypto'

// 14 chars, no look-alike characters (0/O, 1/l/I), always contains letters and digits.
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz'
const DIGITS = '23456789'
const ALL = LETTERS + DIGITS

const pick = (chars) => chars[crypto.randomInt(chars.length)]

const generateTempPassword = (length = 14) => {
    const chars = [pick(LETTERS), pick(DIGITS)]
    while (chars.length < length) chars.push(pick(ALL))
    // Fisher-Yates shuffle with a CSPRNG
    for (let i = chars.length - 1; i > 0; i--) {
        const j = crypto.randomInt(i + 1)
        ;[chars[i], chars[j]] = [chars[j], chars[i]]
    }
    return chars.join('')
}

export default generateTempPassword
