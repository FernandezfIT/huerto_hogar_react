import { Badge, Button, Container, Nav, Navbar } from 'react-bootstrap'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'

export default function AppNavbar() {
  const { user, status, busy, logout } = useAuth()
  const cart = useCart()
  const confirmed = status === 'authenticated' && user
  async function handleLogout() {
    try { await logout() } catch { /* AuthProvider/AuthStatus conserva y presenta el resultado real. */ }
  }
  return <>
    <Navbar bg="light" expand="lg" className="border-bottom mb-4">
      <Container>
        <Navbar.Brand as={NavLink} to="/">Huerto Hogar</Navbar.Brand>
        <Navbar.Toggle aria-controls="main-navbar" />
        <Navbar.Collapse id="main-navbar">
          <Nav className="ms-auto">
            <Nav.Link as={NavLink} to="/">Inicio</Nav.Link>
            <Nav.Link as={NavLink} to="/catalogo">Catalogo</Nav.Link>
            {confirmed && ['ADMIN', 'CLIENTE'].includes(user.rol) ?
              <Nav.Link as={NavLink} to="/carrito">Carrito <Badge bg="success">{cart.hasSnapshot ? cart.count : '—'}</Badge>{cart.needsRefresh ? ' (por confirmar)' : cart.busy ? ' (actualizando)' : ''}</Nav.Link> : null}
            {confirmed && ['ADMIN', 'VENDEDOR'].includes(user.rol) ?
              <Nav.Link as={NavLink} to="/ordenes">Órdenes DEMO</Nav.Link> : null}
            {confirmed && user.rol === 'ADMIN' ? <Nav.Link href="/swagger-ui.html">Swagger</Nav.Link> : null}
            {confirmed ? <>
              <Nav.Link as={NavLink} to="/perfil">{user.username}</Nav.Link>
              <Button variant="outline-secondary" onClick={handleLogout} disabled={busy}>Salir</Button>
            </> : status === 'loading' || busy ? <span role="status">Validando identidad...</span>
              : <Nav.Link as={NavLink} to="/login">Login</Nav.Link>}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  </>
}
