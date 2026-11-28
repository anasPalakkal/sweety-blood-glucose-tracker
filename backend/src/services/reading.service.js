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

export async function createReading(userId, { date, slot, value }) {
  const day = toDateOnly(date)

  try {
    return await prisma.$transaction(async (tx) => {
      const sameDay = await tx.reading.findMany({
        where: { userId, date: day },
        select: { slot: true },
      })

      // The day-full check comes first so its message is reachable. Duplicates show while the day has room.
      if (sameDay.length >= MAX_READINGS_PER_DAY) throw dayFullError()
      if (sameDay.some((reading) => reading.slot === slot)) throw duplicateSlotError(slot)

      const reading = await tx.reading.create({
        data: { userId, date: day, slot, value },
        select: readingFields,
      })
      return toResponse(reading)
    })
  } catch (error) {
    // Two simultaneous requests can both pass the checks; the unique constraint rejects the second.
    if (isUniqueViolation(error)) throw duplicateSlotError(slot)
    throw error
  }
}