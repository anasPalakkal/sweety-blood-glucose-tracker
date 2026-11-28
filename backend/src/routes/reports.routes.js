import { Router } from 'express'
import { getReport } from '../controllers/report.controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { validate } from '../middleware/validate.js'
import { reportQuerySchema } from '../schemas/report.schema.js'

const router = Router()

router.use(authenticate)
router.get('/', validate(reportQuerySchema, 'query'), getReport)

export default router