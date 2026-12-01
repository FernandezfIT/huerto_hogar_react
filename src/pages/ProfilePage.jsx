import { useState } from 'react'
import { Button, Card } from 'react-bootstrap'
import { useAuth } from '../hooks/useAuth'

export default function ProfilePage() {
  const { user, status, busy, renovar } = useAuth()
  const [error, setError] = useState('')
  async function handleRenew() {
    setError('')
    try { await renovar() } catch (failure) {
      if (failure?.name !== 'AbortError') setError(failure?.message || 'No se pudo renovar la sesión.')
    }
  }
  return <section className="py-4">
    <h1 className="h3 mb-4">Mi perfil</h1>
    <Card><Card.Body>
      <h2 className="h5">Identidad</h2>
      {status === 'authenticated' && user ? <>
        <p><strong>Usuario:</strong> {user.username}</p>
        <p><strong>Rol:</strong> {user.rol}</p>
        <p><strong>Expira:</strong> <time dateTime={user.expiraEn}>{user.expiraEn}</time></p>
        <Button variant="outline-success" onClick={handleRenew} disabled={busy}>Renovar sesión</Button>
        <p className="text-muted">Renovación explícita y acotada; no reinicia el límite absoluto de sesión.</p>
      </> : <p>Identidad pendiente de confirmar.</p>}
      {error ? <p role="alert" className="text-danger">{error}</p> : null}
    </Card.Body></Card>
  </section>
}
