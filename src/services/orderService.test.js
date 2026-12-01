import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { getOrder, getOrders } from './orderService'
import { resetCsrfToken } from './httpClient'
import { subscribeAuthInvalidated } from './authEvents'

const summary = { id: 'DEMO-001', fecha: '2026-11-01T10:00:00Z', estado: 'DEMO', origen: 'DEMO', total: 1900, advertencia: 'DEMO; no es una compra.' }
const detail = { ...summary, lineas: [{ productoId: 'FR001', nombreProducto: 'Manzanas Fuji', cantidad: 2, precioUnitario: 950, subtotal: 1900 }] }
const reply = (data, status = 200) => ({ ok: status >= 200 && status < 300, status, headers: { get: () => 'application/json' }, json: async () => data })
beforeEach(() => { resetCsrfToken(); vi.stubGlobal('fetch', vi.fn()) })
afterEach(() => vi.unstubAllGlobals())

test('lista y detalle conservan DTO DEMO/precio histórico, sin agregar autoridad de precio al cliente', async () => {
    fetch.mockResolvedValueOnce(reply([summary])).mockResolvedValueOnce(reply(detail))
    expect(await getOrders()).toEqual([summary]); expect(await getOrder('DEMO-001')).toEqual(detail)
    expect(fetch.mock.calls.map(([url]) => url)).toEqual(['/api/v1/ordenes', '/api/v1/ordenes/DEMO-001'])
    expect(fetch.mock.calls.every(([, options]) => options.method === 'GET' && options.credentials === 'same-origin' && !options.headers.Authorization)).toBe(true)
})
test('no hay caché de datos entre cuentas o lecturas', async () => {
    fetch.mockResolvedValueOnce(reply([summary])).mockResolvedValueOnce(reply([]))
    expect(await getOrders()).toHaveLength(1); expect(await getOrders()).toEqual([]); expect(fetch).toHaveBeenCalledTimes(2)
})
test('lista inválida o repetida no se convierte en vacío ni fallback', async () => {
    for (const data of [null, {}, [summary, summary], [{ ...summary, origen: 'COMPRA' }], [{ ...summary, total: 1.5 }]]) {
        fetch.mockResolvedValueOnce(reply(data))
        await expect(getOrders()).rejects.toMatchObject({ codigo: 'RESPUESTA_INVALIDA', kind: 'protocol' })
    }
})
test('detalle ajeno, líneas vacías o importes incoherentes se rechazan', async () => {
    for (const data of [{ ...detail, id: 'DEMO-002' }, { ...detail, lineas: [] }, { ...detail, total: 999 }, { ...detail, lineas: [{ ...detail.lineas[0], subtotal: 123 }] }]) {
        fetch.mockResolvedValueOnce(reply(data))
        await expect(getOrder('DEMO-001')).rejects.toMatchObject({ kind: 'protocol' })
    }
})
test('ID externo/traversal se rechaza antes de fetch', async () => {
    for (const id of ['../secretos', 'https://otro.test', '//otro', '', null, { id: 'DEMO-001' }]) {
        await expect(getOrder(id)).rejects.toMatchObject({ codigo: 'ENTRADA_INVALIDA' })
    }
    expect(fetch).not.toHaveBeenCalled()
})
test('403 y404 conservan identidad/error;401 protegido sí invalida', async () => {
    const listener = vi.fn(), unsubscribe = subscribeAuthInvalidated(listener)
    try {
        for (const status of [403, 404, 401]) {
            fetch.mockResolvedValueOnce(reply({ codigo: status === 403 ? 'ACCESO_DENEGADO' : status === 404 ? 'RECURSO_NO_ENCONTRADO' : 'NO_AUTENTICADO' }, status))
            await expect(getOrder('DEMO-AUSENTE')).rejects.toMatchObject({ status })
        }
        expect(listener).toHaveBeenCalledOnce(); expect(fetch).toHaveBeenCalledTimes(3)
    } finally { unsubscribe() }
})
test('red y cancelación no se reintentan ni retornan una orden ficticia', async () => {
    fetch.mockRejectedValueOnce(new TypeError('offline'))
    await expect(getOrders()).rejects.toMatchObject({ kind: 'network' })
    const controller = new AbortController(); controller.abort()
    await expect(getOrders({ signal: controller.signal })).rejects.toMatchObject({ name: 'AbortError' })
    expect(fetch).toHaveBeenCalledOnce()
})
