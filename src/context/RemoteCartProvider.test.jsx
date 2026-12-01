import { act, renderHook, waitFor } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { beforeEach, expect, test, vi } from 'vitest'
import { RemoteCartProvider } from './RemoteCartProvider'
import { AuthContext } from './authContext'
import { useCart } from '../hooks/useCart'
const sdk = vi.hoisted(() => ({ getCart: vi.fn(), addLine: vi.fn(), setQuantity: vi.fn(), removeLine: vi.fn() }))
vi.mock('../services/cartService', () => sdk)
const empty = () => ({ lineas: [], total: 0, totalUnidades: 0, advertencias: [] })
const data = (quantity = 1, id = 'FR001') => ({ lineas: [{ producto: { id, nombre: 'Fixture', stock: 150 }, cantidad: quantity, precioUnitario: 990, subtotal: quantity * 990, disponible: true }], total: 990 * quantity, totalUnidades: quantity, advertencias: [] })
const error = () => Object.assign(new Error('Respuesta perdida'), { kind: 'network' })
function deferred() { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no }); return { promise, resolve, reject } }
let auth
function wrapper({ children }) { return <MemoryRouter><AuthContext.Provider value={auth}><RemoteCartProvider>{children}</RemoteCartProvider></AuthContext.Provider></MemoryRouter> }
function hook() { return renderHook(() => ({ cart: useCart(), location: useLocation() }), { wrapper }) }
beforeEach(() => { vi.resetAllMocks(); localStorage.clear(); auth = { status: 'authenticated', busy: false, user: { id: 3, rol: 'CLIENTE' } }; sdk.getCart.mockResolvedValue(empty()) })
async function ready() { const view = hook(); await waitFor(() => expect(view.result.current.cart.status).toBe('success')); return view }

test('invitado y Vendedor no consultan carrito; agregar invitado sólo solicita login', async () => {
  auth = { status: 'anonymous', user: null }; const view = hook()
  act(() => view.result.current.cart.addItem({ id: 'FR001' }))
  expect(view.result.current.location.pathname).toBe('/login'); expect(sdk.getCart).not.toHaveBeenCalled(); expect(sdk.addLine).not.toHaveBeenCalled()
  auth = { status: 'authenticated', user: { id: 2, rol: 'VENDEDOR' } }; view.rerender()
  expect(view.result.current.cart.canAdd).toBe(false); expect(sdk.getCart).not.toHaveBeenCalled()
})
test('loading/error auth ocultan datos y no usan ni migran localStorage', () => {
  localStorage.setItem('huerto-hogar-cart', 'legacy')
  auth = { status: 'loading', user: { id: 3, rol: 'CLIENTE' } }; const view = hook()
  expect(view.result.current.cart.items).toEqual([]); expect(sdk.getCart).not.toHaveBeenCalled()
  auth = { status: 'error', user: null }; view.rerender()
  expect(localStorage.getItem('huerto-hogar-cart')).toBe('legacy'); expect(sdk.getCart).not.toHaveBeenCalled()
})
test('POST no actualiza cantidad/total antes de respuesta y doble click no se encola', async () => {
  const view = await ready(), post = deferred(); sdk.addLine.mockReturnValueOnce(post.promise)
  let pending; act(() => { pending = view.result.current.cart.addItem({ id: 'FR001' }) })
  expect(view.result.current.cart.count).toBe(0); expect(view.result.current.cart.busy).toBe(true)
  await act(async () => view.result.current.cart.addItem({ id: 'FR001' }))
  expect(sdk.addLine).toHaveBeenCalledOnce()
  await act(async () => { post.resolve(data(2)); await pending })
  expect(view.result.current.cart.count).toBe(2); expect(view.result.current.cart.total).toBe(1980)
})
test('respuesta POST perdida conserva instantánea y bloquea replay hasta GET explícito', async () => {
  sdk.getCart.mockResolvedValueOnce(data()); const view = await ready(); sdk.addLine.mockRejectedValueOnce(error())
  await act(async () => view.result.current.cart.addItem({ id: 'FR001' }))
  expect(view.result.current.cart.count).toBe(1); expect(view.result.current.cart.needsRefresh).toBe(true)
  await act(async () => view.result.current.cart.addItem({ id: 'FR001' }))
  expect(sdk.addLine).toHaveBeenCalledOnce()
  sdk.getCart.mockResolvedValueOnce(data(2)); await act(async () => view.result.current.cart.refresh())
  expect(view.result.current.cart.count).toBe(2); expect(view.result.current.cart.needsRefresh).toBe(false); expect(sdk.addLine).toHaveBeenCalledOnce()
})
test('cantidad1 usa DELETE y GET confirmado; falla de GET no finge carrito vacío', async () => {
  sdk.getCart.mockResolvedValueOnce(data()); const view = await ready(); sdk.removeLine.mockResolvedValueOnce(undefined); sdk.getCart.mockRejectedValueOnce(error())
  await act(async () => view.result.current.cart.decreaseQuantity('FR001'))
  expect(sdk.removeLine).toHaveBeenCalledOnce(); expect(sdk.setQuantity).not.toHaveBeenCalled(); expect(view.result.current.cart.count).toBe(1)
  sdk.getCart.mockResolvedValueOnce(empty()); await act(async () => view.result.current.cart.refresh())
  expect(view.result.current.cart.count).toBe(0); expect(sdk.removeLine).toHaveBeenCalledOnce()
})
test('incrementar/decrementar sobre respuesta vigente usa PUT de cantidad absoluta', async () => {
  sdk.getCart.mockResolvedValueOnce(data(2)); sdk.setQuantity.mockResolvedValueOnce(data(3)).mockResolvedValueOnce(data(2)); const view = await ready()
  await act(async () => view.result.current.cart.increaseQuantity('FR001'))
  expect(sdk.setQuantity).toHaveBeenNthCalledWith(1, 'FR001', 3, { signal: expect.any(AbortSignal) })
  await act(async () => view.result.current.cart.decreaseQuantity('FR001'))
  expect(sdk.setQuantity).toHaveBeenNthCalledWith(2, 'FR001', 2, { signal: expect.any(AbortSignal) })
})
test('vaciado parcial no anuncia éxito ni repite DELETE ya confirmado', async () => {
  const value = data(); value.lineas.push(data(1, 'FR002').lineas[0]); value.totalUnidades = 2; value.total = 1980
  sdk.getCart.mockResolvedValueOnce(value); const view = await ready()
  sdk.removeLine.mockResolvedValueOnce(undefined).mockRejectedValueOnce(error())
  await act(async () => view.result.current.cart.clearCart())
  expect(view.result.current.cart.notice).toMatch(/vaciado no confirmada/i); expect(view.result.current.cart.count).toBe(2)
  expect(sdk.removeLine).toHaveBeenCalledTimes(2)
  sdk.getCart.mockResolvedValueOnce(data(1, 'FR002')); await act(async () => view.result.current.cart.refresh())
  expect(view.result.current.cart.count).toBe(1); expect(sdk.removeLine).toHaveBeenCalledTimes(2)
})
test('cambiar cuenta/remontar descarta datos previos y un POST tardío no contamina al nuevo dueño', async () => {
  sdk.getCart.mockResolvedValueOnce(data(2)); const view = await ready(), post = deferred(); sdk.addLine.mockReturnValueOnce(post.promise)
  let pending; act(() => { pending = view.result.current.cart.addItem({ id: 'FR001' }) })
  const signal = sdk.addLine.mock.calls[0][2].signal
  const read = deferred(); sdk.getCart.mockReturnValueOnce(read.promise)
  auth = { status: 'authenticated', user: { id: 9, rol: 'CLIENTE' } }; view.rerender()
  expect(signal.aborted).toBe(true); expect(view.result.current.cart.items).toEqual([])
  await act(async () => { post.resolve(data(3)); await pending; read.resolve(empty()) })
  expect(view.result.current.cart.count).toBe(0)
})
test('fallo inicial no equivale a carrito vacío confirmado y necesita revalidar', async () => {
  sdk.getCart.mockRejectedValueOnce(error()); const view = hook()
  await waitFor(() => expect(view.result.current.cart.status).toBe('error'))
  expect(view.result.current.cart.hasSnapshot).toBe(false); expect(view.result.current.cart.canAdd).toBe(false)
  sdk.getCart.mockResolvedValueOnce(data()); await act(async () => view.result.current.cart.refresh())
  expect(view.result.current.cart.hasSnapshot).toBe(true)
})
