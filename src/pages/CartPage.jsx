/*
  CartPage es la vista completa del carrito.

  Reutiliza CartSummary, así la lógica de líneas y totales no se duplica.
  onNavigate es temporal: mientras la Rama 3 no integre React Router, el
  App cambia de vista con estado.
*/

import { Alert, Button } from 'react-bootstrap'
import { Link } from 'react-router-dom'
import CartSummary from '../components/CartSummary'
import { useCart } from '../hooks/useCart'
import { formatCurrency } from '../utils/formatCurrency'

function CartPage() {
  const cart = useCart()
  const { items, total, increaseQuantity, decreaseQuantity, removeItem, clearCart } = cart

  if (cart.status === 'unavailable') return (
    <section className="py-4">
      <h1 className="h3">Carrito pendiente de integración</h1>
      <Alert variant="warning">{cart.message}</Alert>
      <p>No se recuperan ni migran carritos antiguos de localStorage. La API determinará el carrito propio y sus importes.</p>
      <Link to="/catalogo">Volver al catálogo</Link>
    </section>
  )

  if (cart.source === 'api') return (
    <section className="py-4">
      <h1 className="h3">Carrito de compras</h1>
      <p>Carrito propio confirmado por API. No se migra ni borra el localStorage antiguo.</p>
      <Button variant="outline-secondary" disabled={cart.busy} onClick={() => { void cart.refresh() }}>Consultar carrito</Button>
      {!cart.hasSnapshot ? <p role="status">{cart.status === 'error' ? 'No hay contenido confirmado disponible.' : 'Cargando carrito...'}</p> : <>
        {cart.busy ? <p role="status">Esperando confirmación del servidor; importes anteriores sin actualizar.</p> : null}
        {cart.needsRefresh ? <p>Última instantánea confirmada; actualiza antes de otra acción.</p> : null}
        {cart.advertencias.map((warning, index) => <Alert key={index} variant="warning">{warning}</Alert>)}
        <CartSummary cart={items} onIncreaseQuantity={increaseQuantity} onDecreaseQuantity={decreaseQuantity}
          onRemoveFromCart={removeItem} onClear={clearCart} onSetQuantity={cart.setQuantity}
          busy={cart.busy || cart.needsRefresh} confirmedTotal={total} />
        <p>Total orientativo: <strong>{formatCurrency(total)}</strong></p>
      </>}
      <Alert variant="warning">Compra no implementada en esta entrega. No se reserva ni descuenta stock.</Alert>
      <Link to="/catalogo">Seguir comprando</Link>
    </section>
  )

  const hayProductos = items.length > 0

  return (
    <section className="py-4">
      <h2 className="h3 mb-4">Carrito de compras</h2>

      <CartSummary
        cart={items}
        onIncreaseQuantity={increaseQuantity}
        onDecreaseQuantity={decreaseQuantity}
        onRemoveFromCart={removeItem}
        onClear={clearCart}
      />

      {!hayProductos ? (
        <Alert variant="info" className="mt-4">
          Aun no has agregado productos.{' '}
          <Link to="/catalogo">Ver productos</Link>
        </Alert>
      ) : (
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mt-4">
          <p className="mb-0 fs-5">
            Total orientativo: <strong>{formatCurrency(total)}</strong>
          </p>

          <div className="d-flex gap-2">
            <Link className="btn btn-outline-secondary" to="/catalogo">
              Seguir comprando
            </Link>
          </div>

          <Alert variant="warning" className="w-100 mb-0">
            Compra no implementada en esta entrega.
          </Alert>
        </div>
      )}
    </section>
  )
}

export default CartPage