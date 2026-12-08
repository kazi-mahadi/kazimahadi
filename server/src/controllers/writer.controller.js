import { body, validationResult } from "express-validator"
import bcrypt from "bcryptjs"
import Users from "../models/Users.model.js"
import Blog from "../models/Blog.model.js"
import ApiErrors from "../helpers/ApiErrors.js"
import ApiResponse from "../helpers/ApiResponse.js"
import AsyncHandler from "../helpers/AsyncHandler.js"
import { cacheDel, keys } from "../utils/cache.js"
import { safeUser } from "../utils/serializers.js"

export const addWriter = [
    body('fullName')
        .isString().withMessage('Full name must be 2-80 characters')
        .bail()
        .trim()
        .isLength({ min: 2, max: 80 })
        .withMessage('Full name must be 2-80 characters'),
    body('email')
        .trim()
        .isEmail()
        .withMessage('Enter a valid Email')
        .bail()
        .customSanitizer((v) => v.toLowerCase()),
    body('password')
        .isString().withMessage('Password must be 8-72 characters')
        .bail()
        .isLength({ min: 8 })
        .withMessage('Password must be 8-72 characters')
        .bail()
        // bcrypt only uses the first 72 BYTES of a password
        .custom((v) => Buffer.byteLength(v, 'utf8') <= 72)
        .withMessage('Password must be 8-72 characters'),

    AsyncHandler(async (req, res) => {
        const error = validationResult(req)
        if (!error.isEmpty()) {
            throw new ApiErrors(400, 'unvalid value', error.array())
        }

        const { fullName, email, password } = req.body

        if (await Users.exists({ email })) {
            throw new ApiErrors(409, 'A user with this email already exists')
        }

        const hash = await bcrypt.hash(password, 10)

        const writer = await Users.create({ fullName, email, password: hash, role: 'WRITER' })

        await cacheDel(keys.adminStats())

        return res.status(201).json(new ApiResponse(201, safeUser(writer), 'Writer created'))
    })
]

// Admin list of writers, with how many blogs each writer has written.
export const getWriters = AsyncHandler(async (req, res) => {
    const [writers, counts] = await Promise.all([
        Users.find({ role: 'WRITER' }).select('email fullName createdAt').sort({ createdAt: -1 }).lean(),
        Blog.aggregate([{ $group: { _id: '$author', count: { $sum: 1 } } }]),
    ])
    const countById = new Map(counts.map((c) => [String(c._id), c.count]))

    const data = writers.map((w) => ({ ...w, blogCount: countById.get(String(w._id)) ?? 0 }))
    return res.status(200).json(new ApiResponse(200, data, 'writers fetched'))
})