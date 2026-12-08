import multer from 'multer'
import ApiErrors from '../helpers/ApiErrors.js'

const MAX_SIZE = 5 * 1024 * 1024 // 5 MB
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp']

const multerSingle = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_SIZE, files: 1 },
    fileFilter: (req, file, cb) => {
        if (ALLOWED.includes(file.mimetype)) return cb(null, true)
        cb(new ApiErrors(400, 'Only JPG, PNG or WebP images are allowed'))
    }
}).single('coverImage') // exactly one file, field name "coverImage"

// The mimetype header is sent by the client and can be faked, so also check the real file signature.
const looksLikeImage = (buf) => {
    if (!buf || buf.length < 12) return false
    const jpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff
    const png = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    const webp = buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP'
    return jpeg || png || webp
}

const upload = (req, res, next) => {
    multerSingle(req, res, (err) => {
        if (err) return next(err)
        if (req.file && !looksLikeImage(req.file.buffer)) {
            return next(new ApiErrors(400, 'File is not a valid JPG, PNG or WebP image'))
        }
        next()
    })
}

export default upload
