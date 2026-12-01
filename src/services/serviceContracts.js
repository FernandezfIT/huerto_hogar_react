import { ApiError } from './httpClient'
import { getAuthGeneration, isAuthTransitionInProgress } from './authEvents'

const ROLES = new Set(['ADMIN', 'VENDEDOR', 'CLIENTE'])
const ORDER_ID = /^DEMO-[A-Za-z0-9_-]{1,15}$/
const text = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.length <= max
const positive = value => Number.isSafeInteger(value) && value > 0

export function invalidResponse() {
    return new ApiError('La respuesta del servidor no cumple el contrato.', { codigo: 'RESPUESTA_INVALIDA', kind: 'protocol' })
}
export function authBusy() {
    return new ApiError('Hay una operación de autenticación en curso.', { codigo: 'AUTENTICACION_EN_CURSO', kind: 'protocol' })
}
export function beginProtectedRead() {
    if (isAuthTransitionInProgress()) throw authBusy()
    return getAuthGeneration()
}
export function assertAuthGeneration(generation) {
    if (generation !== getAuthGeneration()) throw new DOMException('La sesión cambió; descarta esta respuesta.', 'AbortError')
}
function instant(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/.test(value)) return false
    const time = Date.parse(value)
    return Number.isFinite(time) && new Date(time).toISOString().slice(0, 19) === value.slice(0, 19)
}
export function identity(data) {
    if (!data || Array.isArray(data) || !positive(data.id) || typeof data.username !== 'string' || !/^[a-z0-9][a-z0-9._-]{2,49}$/.test(data.username)
        || !ROLES.has(data.rol) || !instant(data.expiraEn)) throw invalidResponse()
    return { id: data.id, username: data.username, rol: data.rol, expiraEn: data.expiraEn }
}
export function validateOrderId(id) {
    if (typeof id !== 'string' || !ORDER_ID.test(id)) {
        throw new ApiError('Identificador DEMO inválido.', { codigo: 'ENTRADA_INVALIDA', kind: 'protocol' })
    }
}
function summary(data) {
    if (!data || typeof data.id !== 'string' || !ORDER_ID.test(data.id) || !instant(data.fecha)
        || data.estado !== 'DEMO' || data.origen !== 'DEMO' || !positive(data.total) || !text(data.advertencia, 500)) throw invalidResponse()
    return { id: data.id, fecha: data.fecha, estado: data.estado, origen: data.origen, total: data.total, advertencia: data.advertencia }
}
export function orderList(data) {
    if (!Array.isArray(data)) throw invalidResponse()
    const result = data.map(summary)
    if (new Set(result.map(order => order.id)).size !== result.length) throw invalidResponse()
    return result
}
export function orderDetail(data, id) {
    const result = summary(data)
    if (result.id !== id || !Array.isArray(data.lineas) || data.lineas.length === 0) throw invalidResponse()
    let total = 0
    const lineas = data.lineas.map(line => {
        if (!line || !text(line.productoId, 20) || !text(line.nombreProducto, 120) || !positive(line.cantidad)
            || !positive(line.precioUnitario) || !positive(line.subtotal)) throw invalidResponse()
        const subtotal = line.cantidad * line.precioUnitario
        total += subtotal
        if (!Number.isSafeInteger(subtotal) || !Number.isSafeInteger(total) || subtotal !== line.subtotal) throw invalidResponse()
        return { productoId: line.productoId, nombreProducto: line.nombreProducto, cantidad: line.cantidad,
            precioUnitario: line.precioUnitario, subtotal: line.subtotal }
    })
    if (total !== result.total) throw invalidResponse()
    return { ...result, lineas }
}
