export const MIN_DATE = '2000-01-01'

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function todayLocal() {
  const now = new Date()
  const pad = (number) => String(number).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

// Dates are formatted from the YYYY-MM-DD string directly, so timezones can never shift the day.
export function formatDate(dateString, { withYear = true } = {}) {
  const [year, month, day] = dateString.split('-').map(Number)
  const text = `${day} ${MONTH_NAMES[month - 1]}`
  return withYear ? `${text} ${year}` : text
}

export function formatRange({ from, to }) {
  if (from === to) return formatDate(from)

  const sameYear = from.slice(0, 4) === to.slice(0, 4)
  return `${formatDate(from, { withYear: !sameYear })} – ${formatDate(to)}`
}