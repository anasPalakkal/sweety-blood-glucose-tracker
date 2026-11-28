import * as reportService from '../services/report.service.js'

export async function getReport(req, res) {
  const report = await reportService.getReport(req.user.id, req.validated.query.date)
  res.json({ data: report })
}