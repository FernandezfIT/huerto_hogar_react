import { Alert, Button } from 'react-bootstrap'
import { useCart } from '../hooks/useCart'

export default function CartStatus() {
  const cart = useCart()
  if (cart.source !== 'api' || cart.status === 'inactive' || (!cart.error && !cart.notice)) return null
  return <Alert variant={cart.error ? 'warning' : 'success'} role="status">
    <p><strong>Carrito:</strong></p>
    <p>{cart.notice}</p>
    {cart.error ? <>
      <p>{cart.error.message}</p>
      <p>{cart.hasSnapshot ? 'Se conserva la última instantánea confirmada de esta cuenta; no es una confirmación del resultado perdido.' : 'No hay un contenido confirmado disponible.'}</p>
      <Button variant="outline-dark" disabled={cart.busy} onClick={() => { void cart.refresh() }}>Actualizar carrito</Button>
    </> : null}
  </Alert>
}
