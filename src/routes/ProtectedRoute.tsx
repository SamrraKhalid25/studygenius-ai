import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { PageLoader } from '@/components/ui/PageLoader'

export function ProtectedRoute() {
  const { user, loading, configured } = useAuth()
  const location = useLocation()

  if (loading) return <PageLoader />
  if (!configured) return <Navigate to="/setup" replace />
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  return <Outlet />
}

export function PublicOnlyRoute() {
  const { user, loading, configured } = useAuth()
  if (loading) return <PageLoader />
  if (!configured) return <Navigate to="/setup" replace />
  if (user) return <Navigate to="/dashboard" replace />
  return <Outlet />
}
