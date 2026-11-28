import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { isUniqueViolation } from '../utils/prismaErrors.js'
import { env } from '../config/env.js'
import { prisma } from '../lib/prisma.js'
import { HttpError } from '../utils/httpError.js'

const BCRYPT_COST = 10
export const TOKEN_TTL_DAYS = 7
const publicUser = { id: true, name: true, email: true }

// Compared against when the email is unknown, so response time does not reveal registered emails.
const DUMMY_HASH = bcrypt.hashSync('dummy-password', BCRYPT_COST)

export async function registerUser({ name, email, password }) {
    const passwordHash = await bcrypt.hash(password, BCRYPT_COST)

    try {
        return await prisma.user.create({
            data: { name, email, passwordHash },
            select: publicUser,
        })
    } catch (error) {
        if (isUniqueViolation(error)) {
            throw new HttpError(409, 'Email is already registered', {
                email: 'An account with this email already exists.',
            })
        }
        throw error
    }
}

export async function authenticateUser({ email, password }) {
    const user = await prisma.user.findUnique({ where: { email } })
    const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH)

    if (!user || !passwordMatches) {
        throw new HttpError(401, 'Invalid email or password')
    }

    return { id: user.id, name: user.name, email: user.email }
}

export function signToken(userId) {
    return jwt.sign({}, env.JWT_SECRET, {
        subject: userId,
        expiresIn: `${TOKEN_TTL_DAYS}d`,
    })
}

export async function getUserById(id) {
    const user = await prisma.user.findUnique({ where: { id }, select: publicUser })

    if (!user) {
        throw new HttpError(401, 'Invalid or expired session')
    }

    return user
}