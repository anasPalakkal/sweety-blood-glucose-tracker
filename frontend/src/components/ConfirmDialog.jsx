import { useEffect, useRef } from 'react'

export default function ConfirmDialog({ title, children, confirmLabel, onConfirm, onCancel }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    // Strict Mode runs effects twice in development, so only open the dialog if it is not open yet.
    if (!dialog.open) dialog.showModal()
  }, [])

  // The browser also closes the dialog on Escape; onClose keeps the parent state in sync.
  return (
    <dialog ref={dialogRef} className="dialog" aria-labelledby="confirm-title" onClose={onCancel}>
      <h2 id="confirm-title">{title}</h2>
      <p>{children}</p>
      {/* Cancel comes first so it receives the initial focus, the safer default for a destructive action. */}
      <div className="form-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="btn btn-danger" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  )
}