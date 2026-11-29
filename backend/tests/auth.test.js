import bcrypt from 'bcryptjs'
import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import app from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'
import { resetDatabase } from './helpers.js'

const credentials = { name: 'Test User', email: 'test@example.com', password: 'password123' }

const register = (body = credentials) => request(app).post('/api/auth/register').send(body)

beforeEach(resetDatabase)
afterAll(() => prisma.$disconnect())

describe('POST /api/auth/register', () => {
    it('creates a user, lowercases the email and never returns the password hash', async () => {
        const res = await register({ ...credentials, email: 'Test@Example.com' })

        expect(res.status).toBe(201)
        expect(res.body.data.user).toEqual({
            id: expect.any(String),
            name: 'Test User',
            email: 'test@example.com',
        })
    })

    it('logs the new user in straight away', async () => {
        const agent = request.agent(app)

        const res = await agent.post('/api/auth/register').send(credentials)

        expect(res.status).toBe(201)
        expect(res.headers['set-cookie'][0]).toMatch(/^token=.+HttpOnly/)
        await agent.get('/api/auth/me').expect(200)
    })

    it('stores a bcrypt hash instead of the plain password', async () => {
        await register()
        const user = await prisma.user.findUnique({ where: { email: credentials.email } })

        expect(user.passwordHash).not.toBe(credentials.password)
        expect(user.passwordHash).toMatch(/^\$2[aby]\$/)
        expect(await bcrypt.compare(credentials.password, user.passwordHash)).toBe(true)
    })

    it('rejects a duplicate email regardless of letter case', async () => {
        await register()
        const res = await register({ ...credentials, email: 'TEST@example.com' })

        expect(res.status).toBe(409)
        expect(res.headers['set-cookie']).toBeUndefined()
        expect(res.body.error.fields.email).toBeDefined()
    })

    it('rejects missing fields, an invalid email and a short password', async () => {
        const missing = await register({})
        expect(missing.status).toBe(400)
        expect(Object.keys(missing.body.error.fields)).toEqual(['name', 'email', 'password'])

        const invalid = await register({ ...credentials, email: 'not-an-email', password: 'short' })
        expect(invalid.status).toBe(400)
        expect(invalid.body.error.fields.email).toBe('Please enter a valid email address.')
        expect(invalid.body.error.fields.password).toBe('Password must be at least 8 characters.')
    })
})

describe('POST /api/auth/login', () => {
    beforeEach(() => register())

    it('logs in with valid credentials and sets an http-only cookie', async () => {
        const res = await request(app)
            .post('/api/auth/login')
            .send({ email: 'TEST@example.com', password: credentials.password })

        expect(res.status).toBe(200)
        expect(res.body.data.user.email).toBe('test@example.com')
        expect(res.headers['set-cookie'][0]).toMatch(/^token=.+HttpOnly/)
    })

    it('returns the same error for a wrong password and an unknown email', async () => {
        const wrongPassword = await request(app)
            .post('/api/auth/login')
            .send({ email: credentials.email, password: 'wrong-password' })
        const unknownEmail = await request(app)
            .post('/api/auth/login')
            .send({ email: 'nobody@example.com', password: credentials.password })

        expect(wrongPassword.status).toBe(401)
        expect(unknownEmail.status).toBe(401)
        expect(unknownEmail.body).toEqual(wrongPassword.body)
    })
})

describe('session endpoints', () => {
    it('rejects /me without a session', async () => {
        const res = await request(app).get('/api/auth/me')
        expect(res.status).toBe(401)
    })

    it('returns the current user while logged in and rejects /me after logout', async () => {
        await register()
        const agent = request.agent(app)
        await agent.post('/api/auth/login').send({ email: credentials.email, password: credentials.password })

        const me = await agent.get('/api/auth/me')
        expect(me.status).toBe(200)
        expect(me.body.data.user.email).toBe(credentials.email)

        await agent.post('/api/auth/logout').expect(204)
        await agent.get('/api/auth/me').expect(401)
    })
})