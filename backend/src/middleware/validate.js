import { HttpError } from '../utils/httpError.js'

// Express 5 makes req.query read-only, so validated input is stored on req.validated instead.
export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source])

  if (!result.success) {
    const fields = {}
    for (const issue of result.error.issues) {
      const field = issue.path.join('.') || 'form'
      fields[field] ??= issue.message
    }
    return next(new HttpError(400, 'Validation failed', fields))
  }

  req.validated = { ...req.validated, [source]: result.data }
  next()
}