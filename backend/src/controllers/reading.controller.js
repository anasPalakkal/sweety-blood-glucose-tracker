import * as readingService from '../services/reading.service.js'

export async function create(req, res) {
  const reading = await readingService.createReading(req.user.id, req.validated.body)
  res.status(201).json({ data: { reading } })
}

export async function list(req, res) {
  const readings = await readingService.listReadings(req.user.id, req.validated.query)
  res.json({ data: { readings } })
}

export async function getById(req, res) {
  const reading = await readingService.getReading(req.user.id, req.validated.params.id)
  res.json({ data: { reading } })
}

export async function update(req, res) {
  const reading = await readingService.updateReading(
    req.user.id,
    req.validated.params.id,
    req.validated.body,
  )
  res.json({ data: { reading } })
}

export async function remove(req, res) {
  await readingService.deleteReading(req.user.id, req.validated.params.id)
  res.status(204).end()
}