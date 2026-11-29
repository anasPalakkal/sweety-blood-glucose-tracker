import { useCallback, useEffect, useState } from 'react'
import { api, getApiError } from '../api/client.js'

export function useReport(date) {
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    // A newer request makes this one stale, so quick date changes cannot show the wrong report.
    let stale = false
    setError('')

    api
      .get('/reports', { params: { date } })
      .then((response) => {
        if (!stale) setReport(response.data.data)
      })
      .catch((err) => {
        if (!stale) setError(getApiError(err).message)
      })

    return () => {
      stale = true
    }
  }, [date, reloadKey])

  const refresh = useCallback(() => setReloadKey((key) => key + 1), [])

  // A report for another date is never shown while the requested one loads.
  const current = report?.date === date ? report : null

  return { report: current, loading: !current && !error, error, refresh }
}