import jwt from 'jsonwebtoken'
import Users from '../models/Users.model.js'
import ApiErrors from '../helpers/ApiErrors.js'
import AsyncHandler from '../helpers/AsyncHandler.js'

// Verifies the JWT cookie and loads a FRESH user from MongoDB (role is never taken from the token or the client).
const auth = AsyncHandler(async (req, res, next) => {
    const token = req.cookies?.token
    if (!token) throw new ApiErrors(401, 'Authentication required')

    let decoded
    try {
        decoded = jwt.verify(token, process.env.TOKEN_SECRET)
    } catch (err) {
        throw new ApiErrors(
            401,
            err.name === 'TokenExpiredError' ? 'Session expired, please log in again' : 'Invalid token'
        )
    }

    const user = await Users.findById(decoded.userId).select('-password').lean()
    if (!user) throw new ApiErrors(401, 'User no longer exists')

    req.user = user
    next()
})

export default auth
