import { prisma } from '../lib/prisma.js'
import { HttpError } from '../utils/httpError.js'
import { formatDateOnly, toDateOnly } from '../utils/dates.js'
import { isUniqueViolation } from '../utils/prismaErrors.js'
import { SLOT_LABELS, SLOTS } from '../utils/slots.js'

const MAX_READINGS_PER_DAY = SLOTS.length
const readingFields = { id: true, date: true, slot: true, value: true }

const toResponse = (reading) => ({ ...reading, date: formatDateOnly(reading.date) })

function duplicateSlotError(slot) {
  const label = SLOT_LABELS[slot]
  const article = /^[aeiou]/i.test(label) ? 'an' : 'a'
  const message = `You already have ${article} ${label} reading for this date.`
  return new HttpError(409, message, { slot: message })
}

function dayFullError() {
  const message = `You can add only ${MAX_READINGS_PER_DAY} readings per day.`
  return new HttpError(409, message, { date: message })
}

// The day-full check comes first so its message is reachable. Duplicates show while the day has room.
function assertSlotAvailable(otherReadings, slot) {
  if (otherReadings.length >= MAX_READINGS_PER_DAY) throw dayFullError()
  if (otherReadings.some((reading) => reading.slot === slot)) throw duplicateSlotError(slot)
}

// Two simultaneous requests can both pass the checks; the unique constraint rejects the second one.
async function saveReading(write, slot) {
  try {
    return toResponse(await write())
  } catch (error) {
    if (isUniqueViolation(error)) throw duplicateSlotError(slot)
    throw error
  }
}

async function findOwnedReading(client, userId, id) {
  const reading = await client.reading.findFirst({
    where: { id, userId },
    select: readingFields,
  })

  if (!reading) throw new HttpError(404, 'Reading not found')
  return reading
}

export function createReading(userId, { date, slot, value }) {
  const day = toDateOnly(date)

  return prisma.$transaction(async (tx) => {
    const sameDay = await tx.reading.findMany({
      where: { userId, date: day },
      select: { slot: true },
    })
    assertSlotAvailable(sameDay, slot)

    return saveReading(
      () => tx.reading.create({ data: { userId, date: day, slot, value }, select: readingFields }),
      slot,
    )
  })
}

const readingOrder = [{ date: 'desc' }, { slot: 'asc' }] // the slot enum is declared in day order

const readingScope = (userId, date) => ({ userId, ...(date && { date: toDateOnly(date) }) })

export async function listReadingsInRange(userId, { from, to }) {
  const readings = await prisma.reading.findMany({
    where: { userId, date: { gte: toDateOnly(from), lte: toDateOnly(to) } },
    orderBy: [{ date: 'asc' }, { slot: 'asc' }],
    select: readingFields,
  })

  return readings.map(toResponse)
}

export async function listReadingsPage(userId, { date, page, limit }) {
  const where = readingScope(userId, date)

  const [readings, total] = await Promise.all([
    prisma.reading.findMany({
      where,
      orderBy: readingOrder,
      skip: (page - 1) * limit,
      take: limit,
      select: readingFields,
    }),
    prisma.reading.count({ where }),
  ])

  return {
    readings: readings.map(toResponse),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  }
}

export async function getReading(userId, id) {
  return toResponse(await findOwnedReading(prisma, userId, id))
}

export function updateReading(userId, id, changes) {
  return prisma.$transaction(async (tx) => {
    const current = await findOwnedReading(tx, userId, id)
    const next = {
      date: changes.date ?? formatDateOnly(current.date),
      slot: changes.slot ?? current.slot,
      value: changes.value ?? current.value,
    }
    const day = toDateOnly(next.date)

    // The reading being edited is excluded so it does not conflict with itself.
    const otherReadings = await tx.reading.findMany({
      where: { userId, date: day, id: { not: id } },
      select: { slot: true },
    })
    assertSlotAvailable(otherReadings, next.slot)

    return saveReading(
      () =>
        tx.reading.update({
          where: { id, userId },
          data: { date: day, slot: next.slot, value: next.value },
          select: readingFields,
        }),
      next.slot,
    )
  })
}

export async function deleteReading(userId, id) {
  const { count } = await prisma.reading.deleteMany({ where: { id, userId } })

  if (count === 0) throw new HttpError(404, 'Reading not found')
}