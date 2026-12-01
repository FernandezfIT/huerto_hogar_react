import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { getCsrfToken, request, resetCsrfToken } from './httpClient'
import { beginAuthTransition, endAuthTransition, subscribeAuthInvalidated } from './authEvents'

const reply = (data, status = 200) => ({ ok: status >= 200 && status < 300, status, headers: { get: () => 'application/json' }, json: async () => data })
function deferred() { let resolve; const promise = new Promise(r => { resolve = r }); return { promise, resolve } }
function changeSession() { const ticket = beginAuthTransition(); expect(ticket).not.toBeNull(); endAuthTransition(ticket) }
beforeEach(() => { resetCsrfToken(); vi.stubGlobal('fetch', vi.fn()) })
afterEach(() => vi.unstubAllGlobals())

test('401 antiguo no invalida una generación posterior', async () => {
    const response = deferred(), listener = vi.fn(), unsubscribe = subscribeAuthInvalidated(listener)
    try {
        fetch.mockReturnValue(response.promise)
        const pending = request('/usuarios/me', { auth: true })
        changeSession(); response.resolve(reply({ codigo: 'NO_AUTENTICADO' }, 401))
        await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
        expect(listener).not.toHaveBeenCalled()
    } finally { unsubscribe() }
})
test('200 cuyo JSON llega tarde tampoco entrega datos de la cuenta anterior', async () => {
    const body = deferred(), json = vi.fn(() => body.promise)
    fetch.mockResolvedValue({ ...reply(null), json })
    const pending = request('/ordenes', { auth: true })
    await vi.waitFor(() => expect(json).toHaveBeenCalledOnce())
    changeSession(); body.resolve([{ id: 'DEMO-001' }])
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
})
test('reset invalida un bootstrap pendiente sin borrar el bootstrap nuevo', async () => {
    const old = deferred()
    fetch.mockReturnValueOnce(old.promise).mockResolvedValueOnce(reply({ token: 'nuevo', headerName: 'X-XSRF-TOKEN' }))
    const pending = getCsrfToken(); resetCsrfToken()
    expect((await getCsrfToken()).token).toBe('nuevo')
    old.resolve(reply({ token: 'viejo', headerName: 'X-XSRF-TOKEN' }))
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
    expect((await getCsrfToken()).token).toBe('nuevo'); expect(fetch).toHaveBeenCalledTimes(2)
})
test('cancelar un consumidor no cancela el bootstrap compartido por otro', async () => {
    const response = deferred(), controller = new AbortController()
    fetch.mockReturnValue(response.promise)
    const cancelled = getCsrfToken({ signal: controller.signal }), active = getCsrfToken()
    controller.abort()
    await expect(cancelled).rejects.toMatchObject({ name: 'AbortError' })
    response.resolve(reply({ token: 'compartido', headerName: 'X-XSRF-TOKEN' }))
    expect((await active).token).toBe('compartido'); expect(fetch).toHaveBeenCalledOnce()
})
test('403CSRF limpia caché sólo para un próximo intento explícito; no reintenta ni cierra identidad', async () => {
    const listener = vi.fn(), unsubscribe = subscribeAuthInvalidated(listener)
    try {
        fetch.mockResolvedValueOnce(reply({ token: 'viejo', headerName: 'X-XSRF-TOKEN' }))
            .mockResolvedValueOnce(reply({ codigo: 'CSRF_INVALIDO' }, 403))
            .mockResolvedValueOnce(reply({ token: 'actual', headerName: 'X-XSRF-TOKEN' }))
            .mockResolvedValueOnce(reply({ ok: true }))
        await expect(request('/ejemplo', { method: 'POST', auth: true })).rejects.toMatchObject({ status: 403 })
        expect(fetch).toHaveBeenCalledTimes(2); expect(listener).not.toHaveBeenCalled()
        await request('/ejemplo', { method: 'POST', auth: true })
        expect(fetch).toHaveBeenCalledTimes(4)
        expect(fetch.mock.calls[3][1].headers['X-XSRF-TOKEN']).toBe('actual')
    } finally { unsubscribe() }
})
test('otro cambio de sesión mientras se lee el JSON401 no publica un error viejo', async () => {
    const body = deferred(), json = vi.fn(() => body.promise)
    fetch.mockResolvedValue({ ...reply(null, 401), json })
    const pending = request('/usuarios/me', { auth: true })
    await vi.waitFor(() => expect(json).toHaveBeenCalledOnce())
    changeSession(); body.resolve({ codigo: 'NO_AUTENTICADO' })
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
})
test('una mutación protegida que espera CSRF no sale tras cambiar de generación', async () => {
    const response = deferred(); fetch.mockReturnValue(response.promise)
    const pending = request('/ejemplo', { method: 'POST', auth: true })
    changeSession(); response.resolve(reply({ token: 'csrf', headerName: 'X-XSRF-TOKEN' }))
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' }); expect(fetch).toHaveBeenCalledOnce()
})
test('lectura pública de A no se cancela por un cambio de identidad', async () => {
    const response = deferred(); fetch.mockReturnValue(response.promise)
    const pending = request('/productos'); changeSession(); response.resolve(reply([{ id: 'FR001' }]))
    expect(await pending).toEqual([{ id: 'FR001' }])
})
test('cancelar durante la lectura del body sigue siendo AbortError', async () => {
    const body = deferred(), json = vi.fn(() => body.promise), controller = new AbortController()
    fetch.mockResolvedValue({ ...reply(null), json })
    const pending = request('/ordenes', { auth: true, signal: controller.signal })
    await vi.waitFor(() => expect(json).toHaveBeenCalledOnce())
    controller.abort(); body.resolve([])
    await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
})
