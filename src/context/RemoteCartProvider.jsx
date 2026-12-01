import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CartContext } from './cartContext'
import { useAuth } from '../hooks/useAuth'
import { addLine, getCart, removeLine, setQuantity } from '../services/cartService'

const initial = { data: null, status: 'loading', busy: false, error: null, needsRefresh: false, notice: '' }
const empty = Object.freeze([])

function InactiveCart({ children, authStatus }) {
  const navigate = useNavigate(), location = useLocation()
  const askLogin = useCallback(() => {
    if (authStatus === 'anonymous') navigate('/login', { state: { from: location.pathname + location.search } })
  }, [authStatus, navigate, location.pathname, location.search])
  const value = useMemo(() => ({ source: 'api', status: 'inactive', items: empty, total: 0, count: 0, busy: true,
    canAdd: authStatus === 'anonymous', canOpen: authStatus === 'anonymous',
    addItem: askLogin, increaseQuantity: askLogin, decreaseQuantity: askLogin, removeItem: askLogin, clearCart: askLogin }), [askLogin, authStatus])
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

function OwnedCart({ children }) {
  const [view, setView] = useState(initial)
  const latest = useRef(initial), current = useRef(null), alive = useRef(false)
  const publish = useCallback(value => { if (alive.current) { latest.current = value; setView(value) } }, [])
  const read = useCallback(async operation => {
    try {
      const data = await getCart({ signal: operation.controller.signal })
      if (current.current !== operation || operation.controller.signal.aborted) return false
      publish({ data, status: 'success', busy: false, error: null, needsRefresh: false, notice: '' })
      return true
    } catch (error) {
      if (current.current !== operation || operation.controller.signal.aborted) return false
      publish({ ...latest.current, status: 'error', busy: false, error, needsRefresh: true, notice: 'No se pudo confirmar el contenido. Actualiza el carrito.' })
      return false
    } finally { if (current.current === operation) current.current = null }
  }, [publish])
  useEffect(() => {
    alive.current = true
    const operation = { controller: new AbortController(), mutation: false }
    current.current = operation; void read(operation)
    return () => { alive.current = false; current.current?.controller.abort(); current.current = null }
  }, [read])
  const refresh = useCallback(() => {
    if (current.current?.mutation) return Promise.resolve(false)
    current.current?.controller.abort()
    const operation = { controller: new AbortController(), mutation: false }
    current.current = operation
    publish({ ...latest.current, status: 'loading', busy: true, error: null, notice: '' })
    return read(operation)
  }, [publish, read])
  const mutate = useCallback(async (work, label = 'Operación') => {
    // Exclusión local síncrona: sin doble click encolado ni replay de POST aditivo.
    if (current.current?.mutation || latest.current.needsRefresh) return false
    current.current?.controller.abort()
    const operation = { controller: new AbortController(), mutation: true }
    current.current = operation
    publish({ ...latest.current, busy: true, error: null, notice: '' })
    try {
      const data = await work({ signal: operation.controller.signal })
      if (current.current !== operation || operation.controller.signal.aborted) return false
      publish({ data, status: 'success', busy: false, error: null, needsRefresh: false, notice: 'Contenido confirmado por el servidor.' })
      return true
    } catch (error) {
      if (current.current !== operation || operation.controller.signal.aborted) return false
      // Puede haber cambios aplicados antes de perder una respuesta, especialmente al vaciar.
      publish({ ...latest.current, status: 'error', busy: false, error, needsRefresh: true,
        notice: `${label} no confirmada; puede haber cambios parciales. Actualiza por GET antes de otra acción. No se repetirá automáticamente.` })
      return false
    } finally { if (current.current === operation) current.current = null }
  }, [publish])
  const addItem = useCallback(product => mutate(options => addLine(product.id, 1, options)), [mutate])
  const set = useCallback((id, quantity) => mutate(options => setQuantity(id, quantity, options)), [mutate])
  const removeItem = useCallback(id => mutate(async options => { await removeLine(id, options); return getCart(options) }), [mutate])
  const increaseQuantity = useCallback(id => {
    const line = latest.current.data?.lineas.find(l => l.producto.id === id)
    return line ? set(id, line.cantidad + 1) : Promise.resolve(false)
  }, [set])
  const decreaseQuantity = useCallback(id => {
    const line = latest.current.data?.lineas.find(l => l.producto.id === id)
    return !line ? Promise.resolve(false) : line.cantidad === 1 ? removeItem(id) : set(id, line.cantidad - 1)
  }, [set, removeItem])
  const clearCart = useCallback(() => {
    const ids = latest.current.data?.lineas.map(l => l.producto.id)
    if (!ids?.length) return Promise.resolve(false)
    return mutate(async options => {
      // Cuatro endpoints acordados; no inventar DELETE/carrito o atomicidad global.
      for (const id of ids) await removeLine(id, options)
      return getCart(options)
    }, 'Operación de vaciado')
  }, [mutate])
  const value = useMemo(() => ({ ...view, source: 'api', items: view.data?.lineas.map(l => ({ ...l.producto, cantidad: l.cantidad,
    precioUnitario: l.precioUnitario, subtotal: l.subtotal, disponible: l.disponible })) ?? empty,
    total: view.data?.total ?? 0, count: view.data?.totalUnidades ?? 0, advertencias: view.data?.advertencias ?? empty,
    hasSnapshot: view.data !== null, canAdd: !view.busy && !view.needsRefresh, canOpen: true, refresh, addItem, increaseQuantity, decreaseQuantity, removeItem, clearCart, setQuantity: set,
  }), [view, refresh, addItem, increaseQuantity, decreaseQuantity, removeItem, clearCart, set])
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function RemoteCartProvider({ children }) {
  const { status, user, busy } = useAuth()
  if (status !== 'authenticated' || busy || !['ADMIN', 'CLIENTE'].includes(user?.rol)) return <InactiveCart authStatus={status}>{children}</InactiveCart>
  // Al cambiar identidad/rol (incluso en un render agrupado) nunca se entrega la instantánea anterior.
  return <OwnedCart key={`${user.id}:${user.rol}`}>{children}</OwnedCart>
}
