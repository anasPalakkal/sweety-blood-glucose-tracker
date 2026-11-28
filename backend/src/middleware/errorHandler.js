import { isUniqueViolation } from '../utils/prismaErrors.js'
import { HttpError } from '../utils/httpError.js'

export function notFoundHandler(_req, _res, next) {
    next(new HttpError(404, 'Route not found'))
}

// Express only treats a function as an error handler if it declares four parameters.
export function errorHandler(err, _req, res, _next) {
    if (err instanceof HttpError) {
        return res.status(err.status).json({
            error: { message: err.message, fields: err.fields },
        })
    }

    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ error: { message: 'Invalid JSON body' } })
    }

    if (isUniqueViolation(err)) {
        return res.status(409).json({
            error: { message: 'A record with these values already exists' },
        })
    }

    console.error(err)
    res.status(500).json({ error: { message: 'Something went wrong' } })
}