import * as readingService from '../services/reading.service.js'

export async function create(req, res) {
  const reading = await readingService.createReading(req.user.id, req.validated.body)
  res.status(201).json({ data: { reading } })
}