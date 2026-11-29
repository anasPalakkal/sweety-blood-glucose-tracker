import { useId, useState } from 'react'
import { getFormErrors } from '../api/client.js'
import { MIN_DATE, todayLocal } from '../utils/dates.js'
import { SLOT_LABELS } from '../utils/slots.js'
import FormField from './FormField.jsx'

const VALUE_RANGE_MESSAGE = 'Value must be between 40 and 600 mg/dl.'

function validate({ date, slot, value }) {
    const errors = {}

    if (!date) errors.date = 'Date is required.'
    else if (date < MIN_DATE) errors.date = 'Please enter a valid date.'
    else if (date > todayLocal()) errors.date = 'Date cannot be in the future.'

    if (!slot) errors.slot = 'Please select a time slot.'

    const text = value.trim()
    if (!text) errors.value = 'Please enter a glucose value.'
    else if (!/^\d+$/.test(text) || Number(text) < 40 || Number(text) > 600) {
        errors.value = VALUE_RANGE_MESSAGE
    }

    return errors
}

export default function ReadingForm({ initialValues, submitLabel, onSubmit, onCancel }) {
    const formId = useId()
    const [form, setForm] = useState(initialValues)
    const [errors, setErrors] = useState({})
    const [submitting, setSubmitting] = useState(false)

    const handleChange = (event) => setForm({ ...form, [event.target.name]: event.target.value })

    async function handleSubmit(event) {
        event.preventDefault()
        const fieldErrors = validate(form)
        setErrors(fieldErrors)
        if (Object.keys(fieldErrors).length > 0) return

        setSubmitting(true)
        try {
            await onSubmit({ date: form.date, slot: form.slot, value: Number(form.value) })
        } catch (error) {
            setErrors(getFormErrors(error))
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} noValidate>
            <div className="reading-form-fields">
                <FormField
                    id={`${formId}-date`}
                    name="date"
                    type="date"
                    label="Date"
                    min={MIN_DATE}
                    max={todayLocal()}
                    value={form.date}
                    onChange={handleChange}
                    error={errors.date}
                />
                <FormField
                    as="select"
                    id={`${formId}-slot`}
                    name="slot"
                    label="Time slot"
                    value={form.slot}
                    onChange={handleChange}
                    error={errors.slot}
                >
                    <option value="">Select a time slot</option>
                    {Object.entries(SLOT_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                            {label}
                        </option>
                    ))}
                </FormField>
                <FormField
                    id={`${formId}-value`}
                    name="value"
                    label="Glucose value (mg/dl)"
                    inputMode="numeric"
                    autoComplete="off"
                    value={form.value}
                    onChange={handleChange}
                    error={errors.value}
                />
            </div>
            {errors.form && (
                <p role="alert" className="alert alert-error">
                    {errors.form}
                </p>
            )}
            <div className="form-actions">
                <button type="submit" className="btn" disabled={submitting}>
                    {submitting ? 'Saving…' : submitLabel}
                </button>
                {onCancel && (
                    <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={submitting}>
                        Cancel
                    </button>
                )}
            </div>
        </form>
    )
}