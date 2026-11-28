import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { HttpError } from '../utils/httpError.js'

export function authenticate(req, _res, next) {
  const token = req.cookies.token

  if (!token) {
    return next(new HttpError(401, 'Authentication required'))
  }

  try {
    const { sub } = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] })
    req.user = { id: sub }
    next()
  } catch {
    next(new HttpError(401, 'Invalid or expired session'))
  }
}