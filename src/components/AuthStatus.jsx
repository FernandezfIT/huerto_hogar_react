import { Alert, Button } from 'react-bootstrap'
import { useAuth } from '../hooks/useAuth'

export default function AuthStatus() {
  const { status, error, busy, refreshIdentity, failedAction } = useAuth()
  if (status !== 'error' && !(status === 'authenticated' && error)) return null
  return <Alert variant="warning" role="alert">
    <p>{status === 'error' ? 'Identidad sin confirmar. No se ha confirmado un cierre de sesión.'
      : failedAction === 'logout' ? 'No se confirmó el cierre de sesión. Se conserva la identidad anterior.'
        : 'No se completó la operación de autenticación. Se conserva la identidad anterior.'}</p>
    <p>{error?.message || 'No fue posible comprobar la identidad.'}</p>
    <Button variant="outline-dark" disabled={busy} onClick={() => { void refreshIdentity() }}>Revalidar identidad</Button>
  </Alert>
}
