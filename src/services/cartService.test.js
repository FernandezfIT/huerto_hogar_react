import { beforeEach, expect, test, vi } from 'vitest'
import { addLine, cartDto, getCart, removeLine, setQuantity } from './cartService'
import { request } from './httpClient'
import { beginAuthTransition, endAuthTransition } from './authEvents'
vi.mock('./httpClient', async original => ({ ...await original(), request: vi.fn() }))
const product = { id: 'FR001', nombre: 'Manzanas Fuji', descripcion: 'Descripción de fixture', categoriaId: 'frescas', categoria: 'Frutas Frescas', precio: 1200, precioOferta: 990, stock: 150, unidad: 'kilo', origen: 'Test', imagen: '/images/manzanas.jpeg' }
const fixture = () => ({ lineas: [{ producto: { ...product }, cantidad: 2, precioUnitario: 990, subtotal: 1980, disponible: true }], totalUnidades: 2, total: 1980, advertencias: [] })
beforeEach(() => vi.resetAllMocks())
test('GET propio usa transporte protegido y valida respuesta sin dueño/token', async () => {
  request.mockResolvedValueOnce({ ...fixture(), usuarioId: 99, token: 'not-forwarded' })
  const controller = new AbortController(), data = await getCart({ signal: controller.signal })
  expect(request).toHaveBeenCalledWith('/carrito', { signal: controller.signal, auth: true })
  expect(data).toEqual(fixture()); expect(data.usuarioId).toBeUndefined(); expect(data.token).toBeUndefined()
})
test('POST sólo envía producto/cantidad; PUT es absoluto y DELETE exige204', async () => {
  request.mockResolvedValue(fixture())
  await addLine('FR001', 2); await setQuantity('FR001', 2)
  expect(request).toHaveBeenNthCalledWith(1, '/carrito/lineas', { method: 'POST', body: { productoId: 'FR001', cantidad: 2 }, signal: undefined, auth: true })
  expect(request).toHaveBeenNthCalledWith(2, '/carrito/lineas/FR001', { method: 'PUT', body: { cantidad: 2 }, signal: undefined, auth: true })
  request.mockResolvedValueOnce(undefined); await expect(removeLine('FR001')).resolves.toBeUndefined()
  expect(request).toHaveBeenCalledTimes(3) // No GET oculto ni replay en el servicio.
  request.mockResolvedValueOnce({}); await expect(removeLine('FR001')).rejects.toMatchObject({ kind: 'protocol' })
})
test('inputs fraccionarios/texto/cero/overflow y path traversal se rechazan antes de red', async () => {
  for (const quantity of [0, -1, 1.5, '1', null, NaN, 2147483648]) await expect(addLine('FR001', quantity)).rejects.toMatchObject({ codigo: 'ENTRADA_INVALIDA' })
  for (const id of ['../FR001', 'FR/001', '', undefined]) await expect(removeLine(id)).rejects.toMatchObject({ codigo: 'ENTRADA_INVALIDA' })
  expect(request).not.toHaveBeenCalled()
})
test('DTO vacío es válido; oferta null se normaliza sin inventar descuentos', () => {
  expect(cartDto({ lineas: [], totalUnidades: 0, total: 0, advertencias: [] }).lineas).toEqual([])
  const data = fixture(); data.lineas[0].producto.precioOferta = null; data.lineas[0].precioUnitario = 1200; data.lineas[0].subtotal = data.total = 2400
  expect(cartDto(data).lineas[0].producto.precioOferta).toBeUndefined()
})
test('subtotal/total/unidades/stock incoherentes o dinero inseguro son protocolo, no fallback', () => {
  for (const change of [d => { d.total++ }, d => { d.totalUnidades++ }, d => { d.lineas[0].subtotal++ },
    d => { d.lineas[0].disponible = false }, d => { d.lineas[0].precioUnitario = 1 },
    d => { d.lineas[0].producto.precio = Number.MAX_SAFE_INTEGER + 1 }, d => { d.lineas[0].producto.id = 1 }]) {
    const data = fixture(); change(data); expect(() => cartDto(data)).toThrow(/contrato/)
  }
})
test('líneas duplicadas/estructura corrupta no se convierten a carrito vacío', () => {
  const data = fixture(); data.lineas.push({ ...data.lineas[0] }); data.total *= 2; data.totalUnidades *= 2
  for (const value of [data, null, [], { lineas: null }, { ...fixture(), advertencias: [null] }]) expect(() => cartDto(value)).toThrow()
})
test('cantidad almacenada sobre stock conserva valor y exige advertencia/disponiblefalse', () => {
  const data = fixture(); data.lineas[0].producto.stock = 0; data.lineas[0].disponible = false; data.advertencias = ['Stock insuficiente']
  expect(cartDto(data).lineas[0].cantidad).toBe(2)
  data.advertencias = []; expect(() => cartDto(data)).toThrow()
})
test('401/403/409/red/abort se preservan y nunca se reintenta POST', async () => {
  for (const error of [Object.assign(new Error('fixture'), { status: 409, codigo: 'STOCK_INSUFICIENTE' }),
    ...[401, 403, 503].map(status => Object.assign(new Error('fixture'), { status })),
    Object.assign(new Error('fixture'), { kind: 'network' }), new DOMException('Cancelado', 'AbortError')]) {
    request.mockRejectedValueOnce(error); await expect(addLine('FR001', 1)).rejects.toBe(error)
  }
  expect(request).toHaveBeenCalledTimes(6)
})
test('transición auth impide cart request y respuesta vieja no llega al consumidor', async () => {
  const ticket = beginAuthTransition()
  await expect(getCart()).rejects.toMatchObject({ codigo: 'AUTENTICACION_EN_CURSO' }); expect(request).not.toHaveBeenCalled()
  endAuthTransition(ticket)
  let resolve; request.mockImplementationOnce(() => new Promise(yes => { resolve = yes }))
  const pending = getCart(), next = beginAuthTransition(); endAuthTransition(next); resolve(fixture())
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
})
