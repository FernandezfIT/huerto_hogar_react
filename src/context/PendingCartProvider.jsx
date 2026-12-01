import { useCallback, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CartContext } from './cartContext'
import { useAuth } from '../hooks/useAuth'

const items = Object.freeze([])
const pending = 'Carrito persistido no disponible: falta integrar la API de B. No se ha añadido ningún producto ni realizado una compra.'

// Frontera temporal explícita, no un cartService ficticio. No lee/escribe storage
// ni conserva datos de otra identidad. B sustituirá esta frontera al entregar API/BD.
export function PendingCartProvider({ children }) {
  const { status, user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const blockedAction = useCallback(() => {
    if (status === 'anonymous') {
      navigate('/login', { state: { from: location.pathname + location.search } })
    } else if (status === 'authenticated' && ['ADMIN', 'CLIENTE'].includes(user?.rol)) {
      navigate('/carrito')
    }
    // Loading/error/Vendedor: sin mutación ni fingir éxito.
  }, [status, user, navigate, location.pathname, location.search])
  const value = useMemo(() => ({
    status: 'unavailable', message: pending, items, total: 0, count: 0,
    addItem: blockedAction, increaseQuantity: blockedAction, decreaseQuantity: blockedAction,
    removeItem: blockedAction, clearCart: blockedAction,
  }), [blockedAction])
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
