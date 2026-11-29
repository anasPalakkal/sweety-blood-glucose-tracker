import { useState } from 'react'
import { MIN_DATE, todayLocal } from '../utils/dates.js'

export default function DateSelector({ value, onChange }) {
  const [draft, setDraft] = useState(value)
  const today = todayLocal()

  function handleChange(event) {
    const next = event.target.value
    setDraft(next)
    // Empty or partly typed dates are ignored until they form a valid past date.
    if (next >= MIN_DATE && next <= today) onChange(next)
  }

  // Leaving the field restores the date the page is actually showing.
  const handleBlur = () => setDraft(value)

  return (
    <div className="form-field date-selector">
      <label htmlFor="report-date">Report date</label>
      <input
        id="report-date"
        type="date"
        value={draft}
        min={MIN_DATE}
        max={today}
        onChange={handleChange}
        onBlur={handleBlur}
      />
    </div>
  )
}