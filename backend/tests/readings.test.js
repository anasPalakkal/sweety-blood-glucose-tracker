import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import app from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'
import { toDateOnly, todayLocal } from '../src/utils/dates.js'
import { SLOTS } from '../src/utils/slots.js'
import { loginAs, resetDatabase } from './helpers.js'

const DAY = '2026-11-01'
const MISSING_VALUE_MESSAGE = 'Please enter a glucose value.'
const RANGE_MESSAGE = 'Value must be between 40 and 600 mg/dl.'
const DAY_FULL_MESSAGE = 'You can add only 4 readings per day.'

let agent

const addReading = (overrides = {}, client = agent) =>
    client.post('/api/readings').send({ date: DAY, slot: 'AFTER_LUNCH', value: 132, ...overrides })

const createReading = async (overrides) =>
    (await addReading(overrides).expect(201)).body.data.reading

async function fillDay(date = DAY) {
    for (const slot of SLOTS) {
        await addReading({ date, slot }).expect(201)
    }
}

beforeEach(async () => {
    await resetDatabase()
    agent = await loginAs('test@example.com')
})
afterAll(() => prisma.$disconnect())

describe('POST /api/readings', () => {
    it('creates a reading and returns only its public fields', async () => {
        const res = await addReading()

        expect(res.status).toBe(201)
        expect(res.body.data.reading).toEqual({
            id: expect.any(String),
            date: DAY,
            slot: 'AFTER_LUNCH',
            value: 132,
        })
    })

    it('accepts today as the reading date', async () => {
        await addReading({ date: todayLocal() }).expect(201)
    })

    it('ignores a userId supplied by the client', async () => {
        const other = await loginAs('other@example.com')
        const otherUser = await prisma.user.findUnique({ where: { email: 'other@example.com' } })

        await addReading({ userId: otherUser.id }).expect(201)

        expect((await agent.get('/api/readings')).body.data.readings).toHaveLength(1)
        expect((await other.get('/api/readings')).body.data.readings).toEqual([])
    })

    it.each([
        ['missing', undefined],
        ['empty', ''],
        ['null', null],
    ])('rejects a %s value', async (_label, value) => {
        const res = await addReading({ value })

        expect(res.status).toBe(400)
        expect(res.body.error.fields.value).toBe(MISSING_VALUE_MESSAGE)
    })

    it.each([39, 601, 120.5, 'abc', 0])('rejects the value %s', async (value) => {
        const res = await addReading({ value })

        expect(res.status).toBe(400)
        expect(res.body.error.fields.value).toBe(RANGE_MESSAGE)
    })

    it('accepts the boundary values 40 and 600', async () => {
        await addReading({ slot: 'MORNING_FASTING', value: 40 }).expect(201)
        await addReading({ slot: 'AFTER_DINNER', value: 600 }).expect(201)
    })

    it('rejects a future date', async () => {
        const res = await addReading({ date: '2099-01-01' })

        expect(res.status).toBe(400)
        expect(res.body.error.fields.date).toBe('Date cannot be in the future.')
    })

    it('rejects an impossible date and an unknown slot', async () => {
        const badDate = await addReading({ date: '2026-02-30' })
        expect(badDate.status).toBe(400)
        expect(badDate.body.error.fields.date).toBe('Please enter a valid date.')

        const badSlot = await addReading({ slot: 'BREAKFAST' })
        expect(badSlot.status).toBe(400)
        expect(badSlot.body.error.fields.slot).toBe('Please select a valid time slot.')
    })

    it('rejects a date before the year 2000', async () => {
        const res = await addReading({ date: '1999-12-31' })

        expect(res.status).toBe(400)
        expect(res.body.error.fields.date).toBe('Please enter a valid date.')
    })

    it('rejects a second reading for the same slot and date', async () => {
        await addReading().expect(201)
        const res = await addReading({ value: 150 })

        expect(res.status).toBe(409)
        expect(res.body.error.message).toBe('You already have an After lunch reading for this date.')
    })

    it('allows the same slot on another date and other slots on the same date', async () => {
        await addReading().expect(201)
        await addReading({ date: '2026-11-02' }).expect(201)
        await addReading({ slot: 'MORNING_FASTING' }).expect(201)
        await addReading({ slot: 'AFTER_BREAKFAST' }).expect(201)
    })

    it('rejects a fifth reading in one day', async () => {
        await fillDay()
        const res = await addReading()

        expect(res.status).toBe(409)
        expect(res.body.error.message).toBe(DAY_FULL_MESSAGE)
    })

    it('enforces slot uniqueness in the database as well', async () => {
        await addReading().expect(201)
        const user = await prisma.user.findUnique({ where: { email: 'test@example.com' } })

        await expect(
            prisma.reading.create({
                data: { userId: user.id, date: toDateOnly(DAY), slot: 'AFTER_LUNCH', value: 100 },
            }),
        ).rejects.toMatchObject({ code: 'P2002' })
    })
})

describe('GET /api/readings', () => {
    it('lists readings newest date first with slots in day order', async () => {
        await addReading({ date: '2026-11-01', slot: 'AFTER_DINNER' }).expect(201)
        await addReading({ date: '2026-11-02', slot: 'AFTER_LUNCH' }).expect(201)
        await addReading({ date: '2026-11-01', slot: 'MORNING_FASTING' }).expect(201)

        const res = await agent.get('/api/readings')

        expect(res.body.data.readings.map(({ date, slot }) => `${date} ${slot}`)).toEqual([
            '2026-11-02 AFTER_LUNCH',
            '2026-11-01 MORNING_FASTING',
            '2026-11-01 AFTER_DINNER',
        ])
    })

    it('filters readings by date', async () => {
        await addReading({ date: '2026-11-01' }).expect(201)
        await addReading({ date: '2026-11-02' }).expect(201)

        const res = await agent.get('/api/readings?date=2026-11-02')

        expect(res.body.data.readings).toHaveLength(1)
        expect(res.body.data.readings[0].date).toBe('2026-11-02')
    })
})

describe('GET /api/readings pagination', () => {
  const listPage = (query, client = agent) => client.get('/api/readings').query(query)
  const labels = (res) => res.body.data.readings.map(({ date, slot }) => `${date} ${slot}`)

  beforeEach(async () => {
    await fillDay()
    await addReading({ date: '2026-11-02' }).expect(201)
  })

  it('returns the first page with defaults and pagination details', async () => {
    const res = await listPage({})

    expect(res.status).toBe(200)
    expect(res.body.data.readings).toHaveLength(5)
    expect(res.body.data.pagination).toEqual({ page: 1, limit: 20, total: 5, totalPages: 1 })
  })

  it('splits readings across pages without gaps or repeats', async () => {
    const pages = await Promise.all([1, 2, 3].map((page) => listPage({ page, limit: 2 })))

    expect(pages.map(labels)).toEqual([
      ['2026-11-02 AFTER_LUNCH', '2026-11-01 MORNING_FASTING'],
      ['2026-11-01 AFTER_BREAKFAST', '2026-11-01 AFTER_LUNCH'],
      ['2026-11-01 AFTER_DINNER'],
    ])
    expect(pages[0].body.data.pagination).toEqual({ page: 1, limit: 2, total: 5, totalPages: 3 })
  })

  it('returns an empty list beyond the last page', async () => {
    const res = await listPage({ page: 4, limit: 2 })

    expect(res.status).toBe(200)
    expect(res.body.data.readings).toEqual([])
    expect(res.body.data.pagination.total).toBe(5)
  })

  it('counts only the signed-in user and respects the date filter', async () => {
    const other = await loginAs('other@example.com')
    await addReading({}, other).expect(201)

    const res = await listPage({ date: DAY, limit: 3 })

    expect(res.body.data.pagination).toEqual({ page: 1, limit: 3, total: 4, totalPages: 2 })
  })
})

describe('GET /api/readings pagination validation', () => {
  const PAGE_MESSAGE = 'Page must be a whole number of 1 or more.'
  const LIMIT_MESSAGE = 'Limit must be a whole number between 1 and 100.'

  it.each([
    [{ page: 0 }, 'page', PAGE_MESSAGE],
    [{ page: 'abc' }, 'page', PAGE_MESSAGE],
    [{ page: 1.5 }, 'page', PAGE_MESSAGE],
    [{ page: 100001 }, 'page', 'Page is out of range.'],
    [{ limit: 0 }, 'limit', LIMIT_MESSAGE],
    [{ limit: 101 }, 'limit', LIMIT_MESSAGE],
    [{ limit: 2.5 }, 'limit', LIMIT_MESSAGE],
    [{ limit: '' }, 'limit', LIMIT_MESSAGE],
  ])('rejects %j', async (query, field, message) => {
    const res = await agent.get('/api/readings').query(query)

    expect(res.status).toBe(400)
    expect(res.body.error.fields[field]).toBe(message)
  })
})

describe('PATCH /api/readings/:id', () => {
    it('updates an owned reading', async () => {
        const { id } = await createReading()
        const res = await agent.patch(`/api/readings/${id}`).send({ value: 150 })

        expect(res.status).toBe(200)
        expect(res.body.data.reading).toEqual({ id, date: DAY, slot: 'AFTER_LUNCH', value: 150 })
    })

    it('does not treat the reading being edited as a duplicate of itself', async () => {
        const { id } = await createReading()

        await agent.patch(`/api/readings/${id}`).send({ slot: 'AFTER_LUNCH', value: 150 }).expect(200)
    })

    it('rejects moving a reading into a slot that is already taken', async () => {
        await createReading({ slot: 'MORNING_FASTING' })
        const { id } = await createReading()

        const res = await agent.patch(`/api/readings/${id}`).send({ slot: 'MORNING_FASTING' })

        expect(res.status).toBe(409)
        expect(res.body.error.message).toBe('You already have a Morning (fasting) reading for this date.')
    })

    it('rejects moving a reading onto a day that already has four readings', async () => {
        await fillDay()
        const { id } = await createReading({ date: '2026-11-02' })

        const res = await agent.patch(`/api/readings/${id}`).send({ date: DAY })

        expect(res.status).toBe(409)
        expect(res.body.error.message).toBe(DAY_FULL_MESSAGE)
    })

    it('allows editing a reading on a day that already has four readings', async () => {
        await fillDay()
        const { id } = (await agent.get(`/api/readings?date=${DAY}`)).body.data.readings[0]

        await agent.patch(`/api/readings/${id}`).send({ value: 200 }).expect(200)
    })

    it('rejects a future date and an empty update', async () => {
        const { id } = await createReading()

        const future = await agent.patch(`/api/readings/${id}`).send({ date: '2099-01-01' })
        expect(future.status).toBe(400)
        expect(future.body.error.fields.date).toBe('Date cannot be in the future.')

        const empty = await agent.patch(`/api/readings/${id}`).send({})
        expect(empty.status).toBe(400)
        expect(empty.body.error.fields.form).toBe('Provide at least one field to update.')
    })
})

describe('DELETE /api/readings/:id', () => {
    it('deletes an owned reading', async () => {
        const { id } = await createReading()

        await agent.delete(`/api/readings/${id}`).expect(204)
        await agent.get(`/api/readings/${id}`).expect(404)
    })
})

describe('access control', () => {
    it("hides another user's reading from every endpoint", async () => {
        const { id } = await createReading()
        const intruder = await loginAs('other@example.com')

        expect((await intruder.get('/api/readings')).body.data.readings).toEqual([])
        await intruder.get(`/api/readings/${id}`).expect(404)
        await intruder.patch(`/api/readings/${id}`).send({ value: 100 }).expect(404)
        await intruder.delete(`/api/readings/${id}`).expect(404)

        const owner = await agent.get(`/api/readings/${id}`)
        expect(owner.body.data.reading.value).toBe(132)
    })

    it('rejects unauthenticated requests', async () => {
        await request(app).get('/api/readings').expect(401)
        await request(app).post('/api/readings').send({ date: DAY, slot: 'AFTER_LUNCH', value: 132 }).expect(401)
    })
})