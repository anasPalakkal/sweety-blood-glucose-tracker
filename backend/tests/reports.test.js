import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import app from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'
import { loginAs, resetDatabase } from './helpers.js'

const EMPTY_SUMMARY = { count: 0, highest: null, lowest: null, average: null }

// Readings around the 15 October 2026 boundaries: 31 Aug, 1 Oct and 16 Oct must fall outside some ranges.
const OCTOBER_READINGS = [
    ['2026-08-31', 'AFTER_LUNCH', 130],
    ['2026-09-01', 'AFTER_LUNCH', 120],
    ['2026-09-30', 'AFTER_LUNCH', 110],
    ['2026-10-01', 'AFTER_LUNCH', 100],
    ['2026-10-15', 'MORNING_FASTING', 95],
    ['2026-10-15', 'AFTER_DINNER', 140],
    ['2026-10-16', 'AFTER_LUNCH', 150],
]

let agent

async function seedReadings(readings, client = agent) {
    for (const [date, slot, value] of readings) {
        await client.post('/api/readings').send({ date, slot, value }).expect(201)
    }
}

const getReport = (date, client = agent) => client.get('/api/reports').query({ date })

beforeEach(async () => {
    await resetDatabase()
    agent = await loginAs('test@example.com')
})
afterAll(() => prisma.$disconnect())

describe('GET /api/reports for 15 October 2026', () => {
    beforeEach(() => seedReadings(OCTOBER_READINGS))

    it('daily report covers only the selected date and lists its readings', async () => {
        const res = await getReport('2026-10-15')

        expect(res.status).toBe(200)
        expect(res.body.data.daily).toEqual({
            range: { from: '2026-10-15', to: '2026-10-15' },
            summary: { count: 2, highest: 140, lowest: 95, average: 117.5 },
            readings: [
                { id: expect.any(String), date: '2026-10-15', slot: 'MORNING_FASTING', value: 95 },
                { id: expect.any(String), date: '2026-10-15', slot: 'AFTER_DINNER', value: 140 },
            ],
        })
    })

    it('month-to-date runs from the 1st through the selected date, inclusive', async () => {
        const res = await getReport('2026-10-15')

        expect(res.body.data.monthToDate).toEqual({
            range: { from: '2026-10-01', to: '2026-10-15' },
            summary: { count: 3, highest: 140, lowest: 95, average: 111.7 },
            readings: [
                { id: expect.any(String), date: '2026-10-01', slot: 'AFTER_LUNCH', value: 100 },
                { id: expect.any(String), date: '2026-10-15', slot: 'MORNING_FASTING', value: 95 },
                { id: expect.any(String), date: '2026-10-15', slot: 'AFTER_DINNER', value: 140 },
            ],
        })
    })

    it('previous month covers the whole of September and nothing else', async () => {
        const res = await getReport('2026-10-15')

        expect(res.body.data.previousMonth).toEqual({
            range: { from: '2026-09-01', to: '2026-09-30' },
            summary: { count: 2, highest: 120, lowest: 110, average: 115 },
        })
    })
})

describe('GET /api/reports month boundaries', () => {
    it('uses December of the previous year for a January date', async () => {
        await seedReadings([
            ['2025-11-30', 'AFTER_LUNCH', 90],
            ['2025-12-01', 'AFTER_LUNCH', 100],
            ['2025-12-31', 'AFTER_LUNCH', 120],
            ['2026-01-01', 'AFTER_LUNCH', 130],
        ])

        const { monthToDate, previousMonth } = (await getReport('2026-01-15')).body.data

        expect(previousMonth).toEqual({
            range: { from: '2025-12-01', to: '2025-12-31' },
            summary: { count: 2, highest: 120, lowest: 100, average: 110 },
        })
        expect(monthToDate.summary).toEqual({ count: 1, highest: 130, lowest: 130, average: 130 })
    })

    it('includes 29 February of a leap year in the previous month', async () => {
        await seedReadings([
            ['2024-01-31', 'AFTER_LUNCH', 90],
            ['2024-02-01', 'AFTER_LUNCH', 100],
            ['2024-02-29', 'AFTER_LUNCH', 120],
            ['2024-03-01', 'AFTER_LUNCH', 140],
        ])

        const { monthToDate, previousMonth } = (await getReport('2024-03-10')).body.data

        expect(previousMonth).toEqual({
            range: { from: '2024-02-01', to: '2024-02-29' },
            summary: { count: 2, highest: 120, lowest: 100, average: 110 },
        })
        expect(monthToDate.summary.count).toBe(1)
    })
})

describe('GET /api/reports statistics', () => {
    it.each([
        [[100, 95, 140, 150], 121.3],
        [[100, 100, 101], 100.3],
        [[100, 101], 100.5],
    ])('rounds the average of %j to one decimal (%s)', async (values, expectedAverage) => {
        await seedReadings(values.map((value, index) => [`2026-10-0${index + 1}`, 'AFTER_LUNCH', value]))

        const { summary } = (await getReport('2026-10-15')).body.data.monthToDate

        expect(summary.average).toBe(expectedAverage)
    })

    it('returns an explicit empty state instead of zeros', async () => {
        const res = await getReport('2026-10-15')

        expect(res.status).toBe(200)
        expect(res.body.data.daily.summary).toEqual(EMPTY_SUMMARY)
        expect(res.body.data.daily.readings).toEqual([])
        expect(res.body.data.monthToDate.summary).toEqual(EMPTY_SUMMARY)
        expect(res.body.data.monthToDate.readings).toEqual([])
        expect(res.body.data.previousMonth.summary).toEqual(EMPTY_SUMMARY)
    })

    it('accepts a future selected date and returns empty reports', async () => {
        const res = await getReport('2099-01-01')

        expect(res.status).toBe(200)
        expect(res.body.data.daily.summary).toEqual(EMPTY_SUMMARY)
        expect(res.body.data.previousMonth.range).toEqual({ from: '2098-12-01', to: '2098-12-31' })
    })
})

describe('GET /api/reports access and validation', () => {
    it("never includes another user's readings", async () => {
        const other = await loginAs('other@example.com')
        await seedReadings(OCTOBER_READINGS, other)

        const res = await getReport('2026-10-15')

        expect(res.body.data.daily.summary).toEqual(EMPTY_SUMMARY)
        expect(res.body.data.monthToDate.summary).toEqual(EMPTY_SUMMARY)
        expect(res.body.data.monthToDate.readings).toEqual([])
        expect(res.body.data.previousMonth.summary).toEqual(EMPTY_SUMMARY)
    })

    it('rejects a missing or invalid date', async () => {
        const missing = await agent.get('/api/reports')
        expect(missing.status).toBe(400)
        expect(missing.body.error.fields.date).toBe('Date is required.')

        const invalid = await getReport('2026-13-45')
        expect(invalid.status).toBe(400)
        expect(invalid.body.error.fields.date).toBe('Please enter a valid date.')

        const tooOld = await getReport('0002-03-10')
        expect(tooOld.status).toBe(400)
        expect(tooOld.body.error.fields.date).toBe('Please enter a valid date.')
    })

    it('rejects unauthenticated requests', async () => {
        await request(app).get('/api/reports').query({ date: '2026-10-15' }).expect(401)
    })
})