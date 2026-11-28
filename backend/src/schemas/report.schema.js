import { z } from 'zod'
import { calendarDate } from './reading.schema.js'

export const reportQuerySchema = z.object({ date: calendarDate })