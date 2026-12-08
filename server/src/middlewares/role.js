import ApiErrors from '../helpers/ApiErrors.js'

// usage: authorize('ADMIN')  (must run after auth)
const authorize = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
        return next(new ApiErrors(403, 'You do not have permission to do this'))
    }
    next()
}

export default authorize
