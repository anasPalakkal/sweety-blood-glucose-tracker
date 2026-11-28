import { Router } from 'express'
import { create } from '../controllers/reading.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { validate } from '../middleware/validate.js'
import { createReadingSchema } from '../schemas/reading.schema.js'

const router = Router()

router.use(authenticate)
router.post('/', validate(createReadingSchema), create)

export default router