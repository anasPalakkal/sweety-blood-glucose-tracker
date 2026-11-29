import { SLOT_LABELS } from './slots.js'

const SLOTS = Object.keys(SLOT_LABELS)

function* eachDay(from, to) {
  const cursor = new Date(`${from}T00:00:00Z`)
  const end = new Date(`${to}T00:00:00Z`)

  for (; cursor <= end; cursor.setUTCDate(cursor.getUTCDate() + 1)) {
    yield cursor.toISOString().slice(0, 10)
  }
}

// One row per calendar day. Every slot key is always present, and null (never 0) marks a missing reading,
// so the chart shows a gap instead of a drop to zero.
export function buildChartData({ from, to }, readings) {
  const valueBySlotAndDay = new Map(readings.map(({ date, slot, value }) => [`${date}|${slot}`, value]))

  return Array.from(eachDay(from, to), (day) => ({
    day,
    ...Object.fromEntries(SLOTS.map((slot) => [slot, valueBySlotAndDay.get(`${day}|${slot}`) ?? null])),
  }))
}

const TICK_STEPS = [20, 50, 100]

// Picks round axis bounds and tick marks with at most about eight labels, whatever the data range.
export function buildValueAxis(readings) {
  const values = readings.map(({ value }) => value)
  const low = Math.min(...values) - 10
  const high = Math.max(...values) + 10
  const step = TICK_STEPS.find((candidate) => (high - low) / candidate <= 8)
  const min = Math.floor(low / step) * step
  const max = Math.ceil(high / step) * step
  const ticks = Array.from({ length: (max - min) / step + 1 }, (_, index) => min + index * step)

  return { domain: [min, max], ticks }
}