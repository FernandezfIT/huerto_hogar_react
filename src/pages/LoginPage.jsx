import { useState } from 'react'
import { Button, Card, Form } from 'react-bootstrap'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'

function LoginPage() {
  const { login, status } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const isLoading = status === 'loading'

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    try {
      await login(username.trim(), password)
      navigate('/perfil')
    } catch (err) {
      setError(err && err.message ? err.message : 'No se pudo iniciar sesion.')
    }
  }

  return (
    <section className="py-4">
      <Card className="mx-auto shadow-sm" style={{ maxWidth: '28rem' }}>
        <Card.Body>
          <h1 className="h3 mb-3">Iniciar sesion</h1>

          <p className="text-muted">
            Accede a tu cuenta para revisar tu identidad.
          </p>

          <Form onSubmit={handleSubmit}>
            <Form.Group className="mb-3" controlId="loginUsername">
              <Form.Label>Usuario</Form.Label>
              <Form.Control
                type="text"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                disabled={isLoading}
                required
              />
            </Form.Group>

            <Form.Group className="mb-3" controlId="loginPassword">
              <Form.Label>Contrasena</Form.Label>
              <Form.Control
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                disabled={isLoading}
                required
              />
            </Form.Group>

            {error ? <p className="text-danger small">{error}</p> : null}

            <Button type="submit" variant="success" className="w-100" disabled={isLoading}>
              {isLoading ? 'Ingresando...' : 'Entrar'}
            </Button>
          </Form>

          <p className="mt-3 mb-0 text-center">
            Invitado: puedes navegar el catalogo y el carrito sin iniciar sesion.
          </p>

          <p className="mt-2 mb-0 text-center">
            <Link to="/">Volver al inicio</Link>
          </p>
        </Card.Body>
      </Card>
    </section>
  )
}

export default LoginPage