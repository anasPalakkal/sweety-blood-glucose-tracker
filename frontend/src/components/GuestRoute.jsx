import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

// Waits for the session check before deciding, so signed-in users never see a flash of the form.
export default function GuestRoute() {
  const { user, loading } = useAuth()

  if (loading) return <p className="page-status">Loading…</p>
  return user ? <Navigate to="/" replace /> : <Outlet />
}