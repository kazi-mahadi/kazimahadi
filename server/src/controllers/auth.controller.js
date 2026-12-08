import { body, validationResult } from "express-validator"
import Users from "../models/Users.model.js"
import redis from "../config/redis.js"
import bcrypt from "bcryptjs"
import ApiErrors from "../helpers/ApiErrors.js"
import ApiResponse from "../helpers/ApiResponse.js"
import AsyncHandler from "../helpers/AsyncHandler.js"
import jwt from "jsonwebtoken"
import { safeUser } from "../utils/serializers.js"

const cookieOptions = () => {
    const isProd = process.env.NODE_ENV === 'production'
    return {
        httpOnly: true,
        secure: isProd,
        sameSite: isProd ? 'none' : 'lax',
        maxAge: 10 * 24 * 60 * 60 * 1000
    }
}

export const login = [
    body('email')
        .trim()
        .isEmail()
        .withMessage('Enter a valid Email'),
    body('password')
        .notEmpty()
        .withMessage('Password is required'),

    AsyncHandler(async (req, res) => {
        const error = validationResult(req)
        if (!error.isEmpty()) {
            throw new ApiErrors(400, 'unvalid value', error.array())
        }

        const email = req.body.email.trim().toLowerCase()
        const { password } = req.body

        // rate limit (skipped if Redis is down so login still works)
        const limitKey = `authLimit:${email}`
        if (redis.status === 'ready') {
            try {
                const count = await redis.incr(limitKey)
                if (count === 1) await redis.expire(limitKey, 1800)
                if (count > 10) throw new ApiErrors(429, 'too many request')
            } catch (err) {
                if (err instanceof ApiErrors) throw err
                console.error('rate limit failed:', err.message)
            }
        }

        // always read from MongoDB: the password hash must never be stored in Redis
        const user = await Users.findOne({ email }).lean()

        // same message for "no user" and "wrong password" (prevents email enumeration)
        const isPassCorrect = user ? await bcrypt.compare(password, user.password) : false
        if (!isPassCorrect) {
            throw new ApiErrors(401, 'Invalid email or password')
        }

        const token = jwt.sign({ userId: user._id },
            process.env.TOKEN_SECRET,
            { expiresIn: process.env.TOKEN_EXPIRY || '10d' }
        )

        if (redis.status === 'ready') {
            await redis.del(limitKey).catch(() => {})
        }

        return res
            .status(200)
            .cookie('token', token, cookieOptions())
            .json(
                new ApiResponse(200, safeUser(user), 'user logged in successfully')
            )
    })
]

export const logOut = AsyncHandler(async (req, res) => {
    const { maxAge, ...clearOptions } = cookieOptions()
    return res
        .status(200)
        .clearCookie('token', clearOptions)
        .json(
            new ApiResponse(200, {}, 'user logout successfully')
        )
})

export const me = AsyncHandler(async (req, res) => {
    return res
        .status(200)
        .json(new ApiResponse(200, safeUser(req.user), 'current user'))
})
