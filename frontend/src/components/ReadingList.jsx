import { useState } from 'react'
import { getApiError } from '../api/client.js'
import { formatDate } from '../utils/dates.js'
import { SLOT_LABELS } from '../utils/slots.js'
import ReadingForm from './ReadingForm.jsx'
import ConfirmDialog from './ConfirmDialog.jsx'

export default function ReadingList({ date, readings, onUpdate, onDelete }) {
    const [editingId, setEditingId] = useState(null)
    const [deletingId, setDeletingId] = useState(null)
    const [pendingDelete, setPendingDelete] = useState(null)
    const [message, setMessage] = useState('')
    const [deleteError, setDeleteError] = useState('')

    function startEditing(id) {
        setMessage('')
        setDeleteError('')
        setEditingId(id)
    }

    async function handleUpdate(reading, values) {
        await onUpdate(reading.id, values)
        setEditingId(null)
        setMessage(
            values.date === reading.date
                ? 'Reading updated.'
                : `Reading updated and moved to ${formatDate(values.date)}.`,
        )
    }

    async function handleDelete() {
        const reading = pendingDelete
        setPendingDelete(null)
        setMessage('')
        setDeleteError('')
        setDeletingId(reading.id)
        try {
            await onDelete(reading.id)
            setMessage('Reading deleted.')
        } catch (error) {
            setDeleteError(getApiError(error).message)
        } finally {
            setDeletingId(null)
        }
    }

    return (
        <section className="panel" aria-label="Readings for the selected date">
            <h2>Readings for {formatDate(date)}</h2>
            {message && (
                <p role="status" className="alert alert-success">
                    {message}
                </p>
            )}
            {deleteError && (
                <p role="alert" className="alert alert-error">
                    {deleteError}
                </p>
            )}
            {readings.length === 0 ? (
                <p className="report-empty">No readings recorded for this date yet.</p>
            ) : (
                <ul className="reading-list">
                    {readings.map((reading) => (
                        <li key={reading.id} className="reading-item">
                            {editingId === reading.id ? (
                                <ReadingForm
                                    initialValues={{ date: reading.date, slot: reading.slot, value: String(reading.value) }}
                                    submitLabel="Save changes"
                                    onSubmit={(values) => handleUpdate(reading, values)}
                                    onCancel={() => setEditingId(null)}
                                />
                            ) : (
                                <div className="reading-row">
                                    <div className="reading-info">
                                        <strong>{SLOT_LABELS[reading.slot]}</strong>
                                        <p className="report-range">{formatDate(reading.date)}</p>
                                    </div>
                                    <p className="reading-value">
                                        {reading.value} <span>mg/dl</span>
                                    </p>
                                    <div className="reading-actions">
                                        <button
                                            type="button"
                                            className="btn btn-secondary btn-sm"
                                            aria-label={`Edit ${SLOT_LABELS[reading.slot]} reading`}
                                            onClick={() => startEditing(reading.id)}
                                        >
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            className="btn btn-danger btn-sm"
                                            aria-label={`Delete ${SLOT_LABELS[reading.slot]} reading`}
                                            onClick={() => setPendingDelete(reading)}
                                            disabled={deletingId === reading.id}
                                        >
                                            {deletingId === reading.id ? 'Deleting…' : 'Delete'}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}
            {pendingDelete && (
                <ConfirmDialog
                    title="Delete reading?"
                    confirmLabel="Delete"
                    onConfirm={handleDelete}
                    onCancel={() => setPendingDelete(null)}
                >
                    {SLOT_LABELS[pendingDelete.slot]} reading of {pendingDelete.value} mg/dl on{' '}
                    {formatDate(pendingDelete.date)}. This cannot be undone.
                </ConfirmDialog>
            )}
        </section>
    )
}