import { prisma } from '../lib/prisma.js'
import { getReportRanges, toDateOnly } from '../utils/dates.js'
import { listReadingsInRange } from './reading.service.js'

async function summarize(userId, { from, to }) {
  const { _count, _min, _max, _sum } = await prisma.reading.aggregate({
    where: { userId, date: { gte: toDateOnly(from), lte: toDateOnly(to) } },
    _count: true,
    _min: { value: true },
    _max: { value: true },
    _sum: { value: true },
  })

  if (_count === 0) {
    return { count: 0, highest: null, lowest: null, average: null }
  }

  return {
    count: _count,
    highest: _max.value,
    lowest: _min.value,
    // Integer arithmetic rounds half up to one decimal without floating-point surprises.
    average: Math.floor((20 * _sum.value + _count) / (2 * _count)) / 10,
  }
}

export async function getReport(userId, date) {
  const ranges = getReportRanges(date)

  const [dailySummary, dailyReadings, monthSummary, monthReadings, previousSummary] =
    await Promise.all([
      summarize(userId, ranges.daily),
      listReadingsInRange(userId, ranges.daily),
      summarize(userId, ranges.monthToDate),
      listReadingsInRange(userId, ranges.monthToDate),
      summarize(userId, ranges.previousMonth),
    ])

  return {
    date,
    daily: { range: ranges.daily, summary: dailySummary, readings: dailyReadings },
    monthToDate: { range: ranges.monthToDate, summary: monthSummary, readings: monthReadings },
    previousMonth: { range: ranges.previousMonth, summary: previousSummary },
  }
}