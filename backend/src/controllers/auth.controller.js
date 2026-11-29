import { env } from '../config/env.js'
import {
  authenticateUser,
  getUserById,
  registerUser,
  signToken,
  TOKEN_TTL_DAYS,
} from '../services/auth.service.js'

const isProduction = env.NODE_ENV === 'production'

// Cross-site deployments (separate frontend and backend domains) need SameSite=None, which requires Secure.
const baseCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? 'none' : 'lax',
}

function setSessionCookie(res, userId) {
  res.cookie('token', signToken(userId), {
    ...baseCookieOptions,
    maxAge: TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
  })
}

export async function register(req, res) {
  const user = await registerUser(req.validated.body)
  setSessionCookie(res, user.id)
  res.status(201).json({ data: { user } })
}

export async function login(req, res) {
  const user = await authenticateUser(req.validated.body)
  setSessionCookie(res, user.id)
  res.json({ data: { user } })
}

export function logout(_req, res) {
  res.clearCookie('token', baseCookieOptions)
  res.status(204).end()
}

export async function me(req, res) {
  const user = await getUserById(req.user.id)
  res.json({ data: { user } })
}