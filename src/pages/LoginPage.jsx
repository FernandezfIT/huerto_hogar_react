import { useEffect, useRef, useState } from 'react'
import { Button, Card, Form } from 'react-bootstrap'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

function safeDestination(path) {
  return typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') && !path.includes('\\') && !/^\/(login|registro)([/?#]|$)/.test(path)
    ? path : '/perfil'
}

export default function LoginPage() {
  const { login, status, busy } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const active = useRef(false)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  useEffect(() => { active.current = true; return () => { active.current = false } }, [])
  const isLoading = status === 'loading' || busy
  async function handleSubmit(event) {
    event.preventDefault()
    if (isLoading) return
    setError('')
    const submitted = password
    setPassword('')
    try {
      await login(username.trim(), submitted)
      if (active.current) navigate(safeDestination(location.state?.from), { replace: true })
    } catch (failure) {
      if (active.current && failure?.name !== 'AbortError') setError(failure?.message || 'No se pudo iniciar sesión.')
    }
  }
  return <section className="py-4">
    <Card className="mx-auto shadow-sm" style={{ maxWidth: '28rem' }}><Card.Body>
      <h1 className="h3 mb-3">Iniciar sesion</h1>
      <p className="text-muted">Accede con una cuenta de la base de datos. No hay acceso simulado ni registro público.</p>
      <Form onSubmit={handleSubmit}>
        <Form.Group className="mb-3" controlId="loginUsername">
          <Form.Label>Usuario</Form.Label>
          <Form.Control autoComplete="username" type="text" value={username} onChange={(event) => setUsername(event.target.value)} disabled={isLoading} required />
        </Form.Group>
        <Form.Group className="mb-3" controlId="loginPassword">
          <Form.Label>Contrasena</Form.Label>
          <Form.Control autoComplete="current-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} disabled={isLoading} required />
        </Form.Group>
        {error ? <p role="alert" className="text-danger small">{error}</p> : null}
        <Button type="submit" variant="success" className="w-100" disabled={isLoading}>{isLoading ? 'Ingresando...' : 'Entrar'}</Button>
      </Form>
      <p className="mt-3 mb-0">Invitado: puedes consultar la tienda. El carrito propio requiere identidad válida y su API aún está pendiente.</p>
      <p className="mt-2 mb-0"><Link to="/">Volver al inicio</Link></p>
    </Card.Body></Card>
  </section>
}
