import { Navigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

export default function RequireAdmin({ children }) {
  const { user, status } = useAuth()

  if (status === 'loading') {
    return <p>Cargando identidad...</p>
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (user.rol !== 'ADMIN') {
    return <p>Acceso denegado.</p>
  }

  return children
}