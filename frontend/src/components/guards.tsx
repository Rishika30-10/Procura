import { Navigate, Outlet, useLocation } from 'react-router-dom'
import type { Role } from '../api/types'
import { useAuth } from '../auth/session'
import AccessDenied from '../pages/shared/AccessDenied'

/** Everything inside this layout requires a session. */
export function RequireAuth() {
  const { session } = useAuth()
  const location = useLocation()

  if (!session) {
    return <Navigate to="/signin" replace state={{ from: location.pathname + location.search }} />
  }
  return <Outlet />
}

/**
 * Route guard for a role-scoped section. A signed-in user without the role gets a
 * clean access-denied page instead of an empty screen.
 */
export function RoleGate({ role }: { role: Role }) {
  const { session } = useAuth()
  if (!session) return null
  if (!session.roles.includes(role)) return <AccessDenied required={role} />
  return <Outlet />
}
