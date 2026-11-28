import { Router } from 'express'
import { create, getById, list, remove, update } from '../controllers/reading.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { validate } from '../middleware/validate.js'
import {
  createReadingSchema,
  listReadingsQuerySchema,
  readingIdSchema,
  updateReadingSchema,
} from '../schemas/reading.schema.js'

const router = Router()

router.use(authenticate)

router.post('/', validate(createReadingSchema), create)
router.get('/', validate(listReadingsQuerySchema, 'query'), list)
router.get('/:id', validate(readingIdSchema, 'params'), getById)
router.patch('/:id', validate(readingIdSchema, 'params'), validate(updateReadingSchema), update)
router.delete('/:id', validate(readingIdSchema, 'params'), remove)

export default router