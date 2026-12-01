import { ApiError, request } from './httpClient'
import { assertAuthGeneration, beginProtectedRead, invalidResponse } from './serviceContracts'

const idPattern = /^[A-Za-z0-9._-]{1,20}$/
const integer = value => Number.isSafeInteger(value) && value >= 0
const positive = value => integer(value) && value > 0
const text = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.length <= max
function id(value) {
  if (typeof value !== 'string' || !idPattern.test(value)) throw new ApiError('Identificador de producto inválido.', { codigo: 'ENTRADA_INVALIDA', kind: 'protocol' })
}
function quantity(value) {
  if (!positive(value) || value > 2147483647) throw new ApiError('La cantidad debe ser un entero positivo.', { codigo: 'ENTRADA_INVALIDA', kind: 'protocol' })
}
function product(value) {
  if (!value || typeof value.id !== 'string' || !idPattern.test(value.id) || !text(value.nombre, 120) || !text(value.descripcion, 1000)
      || !text(value.categoriaId, 30) || !text(value.categoria, 100) || !text(value.unidad, 50)
      || !text(value.origen, 100) || !text(value.imagen, 255) || !positive(value.precio) || !integer(value.stock) || value.stock > 2147483647
      || (value.precioOferta != null && (!positive(value.precioOferta) || value.precioOferta >= value.precio))) throw invalidResponse()
  const result = { id: value.id, nombre: value.nombre, descripcion: value.descripcion, categoriaId: value.categoriaId, categoria: value.categoria,
    precio: value.precio, stock: value.stock, unidad: value.unidad, origen: value.origen, imagen: value.imagen }
  if (value.precioOferta != null) result.precioOferta = value.precioOferta
  return result
}
export function cartDto(value) {
  if (!value || !Array.isArray(value.lineas) || !integer(value.total) || !integer(value.totalUnidades)
      || !Array.isArray(value.advertencias) || !value.advertencias.every(w => text(w, 500))) throw invalidResponse()
  let total = 0, units = 0
  const ids = new Set()
  const lineas = value.lineas.map(line => {
    const producto = product(line?.producto)
    if (ids.has(producto.id) || !positive(line.cantidad) || line.cantidad > 2147483647 || !positive(line.precioUnitario)
        || !positive(line.subtotal) || typeof line.disponible !== 'boolean') throw invalidResponse()
    ids.add(producto.id)
    const price = producto.precioOferta ?? producto.precio
    const subtotal = price * line.cantidad
    total += subtotal; units += line.cantidad
    if (price !== line.precioUnitario || subtotal !== line.subtotal || !integer(subtotal) || !integer(total) || !integer(units)
        || line.disponible !== (producto.stock >= line.cantidad)) throw invalidResponse()
    return { producto, cantidad: line.cantidad, precioUnitario: line.precioUnitario, subtotal: line.subtotal, disponible: line.disponible }
  })
  if (total !== value.total || units !== value.totalUnidades || (lineas.some(l => !l.disponible) && value.advertencias.length === 0)) throw invalidResponse()
  return { lineas, total, totalUnidades: units, advertencias: [...value.advertencias] }
}
async function call(path, options) {
  const generation = beginProtectedRead()
  const result = await request(path, { ...options, auth: true })
  assertAuthGeneration(generation)
  return result
}
export async function getCart({ signal } = {}) { return cartDto(await call('/carrito', { signal })) }
export async function addLine(productoId, cantidad, { signal } = {}) {
  id(productoId); quantity(cantidad)
  return cartDto(await call('/carrito/lineas', { method: 'POST', body: { productoId, cantidad }, signal }))
}
export async function setQuantity(productoId, cantidad, { signal } = {}) {
  id(productoId); quantity(cantidad)
  return cartDto(await call(`/carrito/lineas/${encodeURIComponent(productoId)}`, { method: 'PUT', body: { cantidad }, signal }))
}
export async function removeLine(productoId, { signal } = {}) {
  id(productoId)
  const result = await call(`/carrito/lineas/${encodeURIComponent(productoId)}`, { method: 'DELETE', signal })
  if (result !== undefined) throw invalidResponse()
}
