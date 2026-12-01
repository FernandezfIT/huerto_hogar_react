import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { ApiError, getCsrfToken, request, resetCsrfToken } from './httpClient'
import { subscribeAuthInvalidated } from './authEvents'

function reply(data, status = 200, type = 'application/json') {
    return { ok: status >= 200 && status < 300, status,
        headers: { get: () => type }, json: async () => data }
}

beforeEach(() => {
    resetCsrfToken()
    vi.stubGlobal('fetch', vi.fn())
})
afterEach(() => vi.unstubAllGlobals())

test('GET usa prefijo, cookies del mismo origen y JSON sin Authorization', async () => {
    fetch.mockResolvedValue(reply([{ id: 'FR001' }]))
    expect(await request('/productos')).toEqual([{ id: 'FR001' }])
    const [url, options] = fetch.mock.calls[0]
    expect(url).toBe('/api/v1/productos')
    expect(options.credentials).toBe('same-origin')
    expect(options.redirect).toBe('error')
    expect(options.headers.Authorization).toBeUndefined()
})

test('401 protegido invalida identidad; 403 conserva la identidad válida', async () => {
    const listener = vi.fn()
    const unsubscribe = subscribeAuthInvalidated(listener)
    try {
        fetch.mockResolvedValueOnce(reply({ codigo: 'NO_AUTENTICADO', mensaje: 'Login requerido' }, 401))
        await expect(request('/usuarios/me', { auth: true })).rejects.toMatchObject({ status: 401, codigo: 'NO_AUTENTICADO', kind: 'http' })
        expect(listener).toHaveBeenCalledTimes(1)
        fetch.mockResolvedValueOnce(reply({ codigo: 'ACCESO_DENEGADO', mensaje: 'Sin permiso' }, 403))
        await expect(request('/ordenes', { auth: true })).rejects.toMatchObject({ status: 403 })
        expect(listener).toHaveBeenCalledTimes(1)
    } finally { unsubscribe() }
})

test('respuestas HTML y JSON roto son fallos de protocolo, no listas vacías', async () => {
    fetch.mockResolvedValueOnce(reply('<html>', 200, 'text/html'))
    await expect(request('/productos')).rejects.toMatchObject({ kind: 'protocol', status: 200 })
    fetch.mockResolvedValueOnce({ ...reply(null), json: async () => { throw new SyntaxError('broken') } })
    await expect(request('/productos')).rejects.toMatchObject({ kind: 'protocol' })
})

test('un fallo de red no se reintenta ni se presenta como éxito', async () => {
    fetch.mockRejectedValue(new TypeError('offline'))
    await expect(request('/productos')).rejects.toMatchObject({ kind: 'network', status: 0 })
    expect(fetch).toHaveBeenCalledTimes(1)
})

test('cancelación preserva AbortError y no invalida autenticación', async () => {
    const error = new DOMException('Cancelado', 'AbortError')
    fetch.mockRejectedValue(error)
    await expect(request('/productos')).rejects.toBe(error)
    const controller = new AbortController()
    controller.abort()
    await expect(request('/productos', { signal: controller.signal })).rejects.toMatchObject({ name: 'AbortError' })
    expect(fetch).toHaveBeenCalledTimes(1)
})

test('POST envía CSRF obtenido por bootstrap; 204 no intenta leer JSON', async () => {
    fetch.mockResolvedValueOnce(reply({ token: 'csrf-de-prueba', headerName: 'X-XSRF-TOKEN' }))
    fetch.mockResolvedValueOnce({ ...reply(null, 204), json: vi.fn() })
    expect(await request('/carrito/lineas', { method: 'POST', body: { productoId: 'FR001', cantidad: 1 }, auth: true })).toBeUndefined()
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(fetch.mock.calls[0][0]).toBe('/api/v1/auth/csrf')
    expect(fetch.mock.calls[1][1].headers['X-XSRF-TOKEN']).toBe('csrf-de-prueba')
    expect(fetch.mock.calls[1][1].body).toBe('{"productoId":"FR001","cantidad":1}')
})

test('bootstrap CSRF concurrente se comparte; una respuesta inválida bloquea la mutación', async () => {
    fetch.mockResolvedValueOnce(reply({ token: 'csrf-de-prueba', headerName: 'X-XSRF-TOKEN' }))
    await Promise.all([getCsrfToken(), getCsrfToken()])
    expect(fetch).toHaveBeenCalledTimes(1)
    resetCsrfToken()
    fetch.mockResolvedValueOnce(reply({ token: 'x', headerName: 'Authorization' }))
    await expect(request('/carrito/lineas', { method: 'POST' })).rejects.toBeInstanceOf(ApiError)
    expect(fetch).toHaveBeenCalledTimes(2)
})

test('rutas externas o que salen de /api/v1 se rechazan antes de fetch', async () => {
    for (const path of ['https://otro.test', '//otro.test', '/../secretos', '/%2e%2e/secretos', '/productos#otro']) {
        await expect(request(path)).rejects.toMatchObject({ kind: 'protocol' })
    }
    expect(fetch).not.toHaveBeenCalled()
})
