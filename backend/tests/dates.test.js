import { describe, expect, it } from 'vitest'
import { getReportRanges, isValidDateString } from '../src/utils/dates.js'

describe('getReportRanges', () => {
    it.each([
        ['mid month', '2026-10-15', '2026-10-01', '2026-09-01', '2026-09-30'],
        ['first day of the month', '2026-10-01', '2026-10-01', '2026-09-01', '2026-09-30'],
        ['31st of a month after a shorter month', '2026-03-31', '2026-03-01', '2026-02-01', '2026-02-28'],
        ['year boundary', '2027-01-15', '2027-01-01', '2026-12-01', '2026-12-31'],
        ['leap year February', '2028-03-10', '2028-03-01', '2028-02-01', '2028-02-29'],
        ['non-leap February', '2027-03-10', '2027-03-01', '2027-02-01', '2027-02-28'],
        ['previous month with 31 days', '2026-09-10', '2026-09-01', '2026-08-01', '2026-08-31'],
    ])('%s', (_label, selected, monthStart, previousFrom, previousTo) => {
        expect(getReportRanges(selected)).toEqual({
            daily: { from: selected, to: selected },
            monthToDate: { from: monthStart, to: selected },
            previousMonth: { from: previousFrom, to: previousTo },
        })
    })
})

describe('isValidDateString', () => {
    it.each(['2026-10-15', '2028-02-29', '2000-01-01'])('accepts %s', (value) => {
        expect(isValidDateString(value)).toBe(true)
    })

    it.each(['', '2026-1-5', '2026-02-30', '2027-02-29', '2026-13-01', 'tomorrow', '1999-12-31', '0002-03-10'])(
        'rejects "%s"',
        (value) => {
            expect(isValidDateString(value)).toBe(false)
        },
    )
})