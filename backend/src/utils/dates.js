const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export const toDateOnly = (value) => new Date(`${value}T00:00:00Z`)

export const formatDateOnly = (date) => date.toISOString().slice(0, 10)

export function isValidDateString(value) {
  if (!DATE_PATTERN.test(value)) return false

  const parsed = toDateOnly(value)
  // Dates that roll over (2026-02-30) do not round-trip to the same string.
  return !Number.isNaN(parsed.getTime()) && formatDateOnly(parsed) === value
}

// "Today" is the server's local calendar date, not UTC, to avoid rejecting valid same-day readings.
export function todayLocal() {
  const now = new Date()
  const pad = (number) => String(number).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}