import { z } from 'zod'
import { isValidDateString, todayLocal } from '../utils/dates.js'
import { SLOTS } from '../utils/slots.js'

const VALUE_RANGE_MESSAGE = 'Value must be between 40 and 600 mg/dl.'

const isBlank = (input) => input === undefined || input === null || input === ''

const requiredOrInvalid = (requiredMessage, invalidMessage) => (issue) =>
    isBlank(issue.input) ? requiredMessage : invalidMessage

export const calendarDate = z
    .string({ error: requiredOrInvalid('Date is required.', 'Please enter a valid date.') })
    .min(1, 'Date is required.')
    .refine(isValidDateString, 'Please enter a valid date.')

const dateField = calendarDate.refine((value) => value <= todayLocal(), 'Date cannot be in the future.')

const slotField = z.enum(SLOTS, {
    error: requiredOrInvalid('Please select a time slot.', 'Please select a valid time slot.'),
})

// A real JSON number is required, so "" and null are never coerced to 0.
const valueField = z
    .number({ error: requiredOrInvalid('Please enter a glucose value.', VALUE_RANGE_MESSAGE) })
    .int(VALUE_RANGE_MESSAGE)
    .min(40, VALUE_RANGE_MESSAGE)
    .max(600, VALUE_RANGE_MESSAGE)

const readingShape = { date: dateField, slot: slotField, value: valueField }

export const createReadingSchema = z.object(readingShape)

export const updateReadingSchema = z
    .object(readingShape)
    .partial()
    .refine((changes) => Object.keys(changes).length > 0, 'Provide at least one field to update.')

export const readingIdSchema = z.object({ id: z.uuid('Invalid reading id.') })

const PAGE_MESSAGE = 'Page must be a whole number of 1 or more.'
const LIMIT_MESSAGE = 'Limit must be a whole number between 1 and 100.'

export const listReadingsQuerySchema = z.object({
  date: calendarDate.optional(),
  // Query values arrive as strings; an empty string coerces to 0 and is rejected, not defaulted.
  page: z.coerce
    .number({ error: PAGE_MESSAGE })
    .int(PAGE_MESSAGE)
    .min(1, PAGE_MESSAGE)
    .max(100_000, 'Page is out of range.')
    .default(1),
  limit: z.coerce
    .number({ error: LIMIT_MESSAGE })
    .int(LIMIT_MESSAGE)
    .min(1, LIMIT_MESSAGE)
    .max(100, LIMIT_MESSAGE)
    .default(20),
})