import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'

// Waits for the session check before deciding, so a page refresh never bounces a signed-in user to login.
export default function ProtectedRoute() {
  const { user, loading } = useAuth()

  if (loading) return <p className="page-status">Loading…</p>
  return user ? <Outlet /> : <Navigate to="/login" replace />
}