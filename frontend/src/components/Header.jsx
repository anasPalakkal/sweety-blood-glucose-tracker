import { useState } from 'react'
import { getApiError } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'

export default function Header() {
  const { user, logout } = useAuth()
  const [error, setError] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    setError('')
    try {
      await logout()
    } catch (err) {
      setError(getApiError(err).message)
      setLoggingOut(false)
    }
  }

  return (
    <header className="app-header">
      <p className="brand">Sweety</p>
      <div className="app-header-user">
        <span>{user.name}</span>
        <button type="button" className="btn btn-secondary" onClick={handleLogout} disabled={loggingOut}>
          {loggingOut ? 'Logging out…' : 'Log out'}
        </button>
      </div>
      {error && (
        <p role="alert" className="alert alert-error">
          {error}
        </p>
      )}
    </header>
  )
}