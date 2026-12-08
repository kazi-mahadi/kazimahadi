const errorHandler = (error, req, res, next) => {
    let status = error.status || 500
    let message = error.message

    if (error.name === 'MulterError') {
        status = 400
        if (error.code === 'LIMIT_FILE_SIZE') message = 'Image must be 5 MB or smaller'
        else if (error.code === 'LIMIT_UNEXPECTED_FILE') message = 'Unexpected file field, use "coverImage" (one image only)'
    } else if (error.name === 'ValidationError' && error.errors) {
        status = 400
    } else if (error.name === 'CastError') {
        status = 400
        message = 'Invalid ID'
    } else if (error.code === 11000) {
        status = 409
        message = 'Duplicate value'
    }

    // never leak internal details for server errors
    if (status >= 500) {
        console.error(error)
        message = 'Internal server error'
    }

    return res
        .status(status)
        .json({
            success: false,
            message: message || 'Internal server error',
            error: error.error || [],
            data: null
        })
}

export default errorHandler
