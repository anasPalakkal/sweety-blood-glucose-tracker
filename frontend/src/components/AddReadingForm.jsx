import { useState } from 'react'
import { formatDate } from '../utils/dates.js'
import ReadingForm from './ReadingForm.jsx'

export default function AddReadingForm({ date, onCreate }) {
  const [message, setMessage] = useState('')
  const [formVersion, setFormVersion] = useState(0)

  async function handleSubmit(values) {
    setMessage('')
    await onCreate(values)
    setMessage(`Reading saved for ${formatDate(values.date)}.`)
    // A new key remounts the form, which clears the slot and value for the next entry.
    setFormVersion((version) => version + 1)
  }

  return (
    <section className="panel add-reading" aria-label="Add reading">
      <h2>Add reading</h2>
      {message && (
        <p role="status" className="alert alert-success">
          {message}
        </p>
      )}
      <ReadingForm
        key={formVersion}
        initialValues={{ date, slot: '', value: '' }}
        submitLabel="Save reading"
        onSubmit={handleSubmit}
      />
    </section>
  )
}