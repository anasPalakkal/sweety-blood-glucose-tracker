import { env } from '../config/env.js'
import {
  authenticateUser,
  registerUser,
  signToken,
  TOKEN_TTL_DAYS,
} from '../services/auth.service.js'

const isProduction = env.NODE_ENV === 'production'

// Cross-site deployments (separate frontend and backend domains) need SameSite=None, which requires Secure.
const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? 'none' : 'lax',
  maxAge: TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
}

export async function register(req, res) {
  const user = await registerUser(req.validated.body)
  res.status(201).json({ data: { user } })
}

export async function login(req, res) {
  const user = await authenticateUser(req.validated.body)
  res.cookie('token', signToken(user.id), cookieOptions)
  res.json({ data: { user } })
}