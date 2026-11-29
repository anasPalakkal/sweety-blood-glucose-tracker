const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export const MIN_DATE = '2000-01-01'

export const toDateOnly = (value) => new Date(`${value}T00:00:00Z`)

export const formatDateOnly = (date) => date.toISOString().slice(0, 10)

export function isValidDateString(value) {
    if (!DATE_PATTERN.test(value) || value < MIN_DATE) return false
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

// All arithmetic uses UTC date-only values, so local timezones can never shift a day.
export function getReportRanges(selectedDate) {
    const [year, month] = selectedDate.split('-').map(Number)
    const monthDate = (monthIndex, day) => formatDateOnly(new Date(Date.UTC(year, monthIndex, day)))

    return {
        daily: { from: selectedDate, to: selectedDate },
        monthToDate: { from: monthDate(month - 1, 1), to: selectedDate },
        // Day 0 of a month is the last day of the previous month, which covers month length and leap years.
        // A negative month index rolls January back into December of the previous year.
        previousMonth: { from: monthDate(month - 2, 1), to: monthDate(month - 1, 0) },
    }
}