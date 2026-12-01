import { Fragment } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export default function RequireRole({ allowed, children }) {
  const { user, status, busy } = useAuth()
  const location = useLocation()
  if (status === 'loading' || busy) return <p role="status">Cargando identidad...</p>
  if (status === 'error') return <p>Acceso pendiente de revalidar la identidad.</p>
  if (status !== 'authenticated' || !user) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />
  }
  if (allowed && !allowed.includes(user.rol)) return <p role="alert">Acceso denegado.</p>
  // También aísla hijos si React agrupa loading+login en un solo render.
  return <Fragment key={`${user.id}:${user.rol}`}>{children}</Fragment>
}
