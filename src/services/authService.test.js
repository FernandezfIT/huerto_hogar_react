import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { getCsrf, getMe, isAuthBusy, login, logout, renovar } from './authService'
import { getOrders } from './orderService'
import { resetCsrfToken } from './httpClient'
import { subscribeAuthInvalidated } from './authEvents'

const user = { id: 1, username: 'admin.demo', rol: 'ADMIN', expiraEn: '2026-12-01T12:30:00Z' }
const csrf = token => ({ token, headerName: 'X-XSRF-TOKEN' })
const reply = (data, status = 200) => ({ ok: status >= 200 && status < 300, status, headers: { get: () => 'application/json' }, json: async () => data })
const credentials = { username: 'admin.demo', password: 'clave-sólo-de-fixture', rol: 'CLIENTE', id: 99 }
function deferred() { let resolve; const promise = new Promise(r => { resolve = r }); return { promise, resolve } }
beforeEach(() => { resetCsrfToken(); vi.stubGlobal('fetch', vi.fn()) })
afterEach(() => vi.unstubAllGlobals())

test('login sólo envía credenciales y devuelve DTO conocido sin persistencia de credenciales', async () => {
    const storage = vi.spyOn(Storage.prototype, 'setItem')
    try {
        fetch.mockResolvedValueOnce(reply(csrf('csrf'))).mockResolvedValueOnce(reply({ ...user, token: 'campo-no-retornado' }))
        expect(await login(credentials)).toEqual(user)
        expect(fetch.mock.calls[1][0]).toBe('/api/v1/auth/login')
        expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ username: credentials.username, password: credentials.password })
        expect(fetch.mock.calls[1][1].headers.Authorization).toBeUndefined()
        expect(storage).not.toHaveBeenCalled(); expect(isAuthBusy()).toBe(false)
    } finally { storage.mockRestore() }
})
test('login descarta CSRF anterior y fuerza bootstrap posterior al cambio', async () => {
    fetch.mockResolvedValueOnce(reply(csrf('anterior'))).mockResolvedValueOnce(reply(csrf('para-login')))
        .mockResolvedValueOnce(reply(user)).mockResolvedValueOnce(reply(csrf('posterior')))
    await getCsrf(); await login(credentials)
    expect((await getCsrf()).token).toBe('posterior'); expect(fetch).toHaveBeenCalledTimes(4)
    expect(fetch.mock.calls[2][1].headers['X-XSRF-TOKEN']).toBe('para-login')
})
test('renovar explícito conserva caché CSRF y no inicia un bucle', async () => {
    fetch.mockResolvedValueOnce(reply(csrf('estable'))).mockResolvedValueOnce(reply(user))
    await getCsrf(); expect(await renovar()).toEqual(user)
    expect((await getCsrf()).token).toBe('estable'); expect(fetch).toHaveBeenCalledTimes(2)
})
test('mutaciones concurrentes y lecturas protegidas durante transición se rechazan sin cola ni red extra', async () => {
    const response = deferred()
    fetch.mockResolvedValueOnce(reply(csrf('csrf'))).mockReturnValueOnce(response.promise)
    const first = login(credentials)
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(2))
    expect(isAuthBusy()).toBe(true)
    for (const operation of [() => renovar(), () => logout(), () => login(credentials), () => getMe(), () => getOrders()]) {
        await expect(operation()).rejects.toMatchObject({ codigo: 'AUTENTICACION_EN_CURSO' })
    }
    expect(fetch).toHaveBeenCalledTimes(2)
    response.resolve(reply(user)); await first; expect(isAuthBusy()).toBe(false)
})
test('login401 no invalida una identidad previa ni reintenta', async () => {
    const listener = vi.fn(), unsubscribe = subscribeAuthInvalidated(listener)
    try {
        fetch.mockResolvedValueOnce(reply(csrf('csrf'))).mockResolvedValueOnce(reply({ codigo: 'NO_AUTENTICADO' }, 401))
        await expect(login(credentials)).rejects.toMatchObject({ status: 401, codigo: 'NO_AUTENTICADO' })
        expect(listener).not.toHaveBeenCalled(); expect(fetch).toHaveBeenCalledTimes(2)
    } finally { unsubscribe() }
})
test('getMe y renovar401 mantienen su error HTTP y notifican invalidación actual', async () => {
    const listener = vi.fn(), unsubscribe = subscribeAuthInvalidated(listener)
    try {
        fetch.mockResolvedValueOnce(reply({ codigo: 'NO_AUTENTICADO' }, 401))
        await expect(getMe()).rejects.toMatchObject({ status: 401 })
        fetch.mockResolvedValueOnce(reply(csrf('csrf'))).mockResolvedValueOnce(reply({ codigo: 'NO_AUTENTICADO' }, 401))
        await expect(renovar()).rejects.toMatchObject({ status: 401 })
        expect(listener).toHaveBeenCalledTimes(2)
    } finally { unsubscribe() }
})
test('logout confirmado204 notifica después de liberar transición', async () => {
    const busyAtNotification = [], listener = vi.fn(() => busyAtNotification.push(isAuthBusy())), unsubscribe = subscribeAuthInvalidated(listener)
    try {
        fetch.mockResolvedValueOnce(reply(csrf('csrf'))).mockResolvedValueOnce(reply(null, 204))
        expect(await logout()).toBeUndefined(); expect(listener).toHaveBeenCalledWith({ reason: 'logout' })
        expect(busyAtNotification).toEqual([false])
    } finally { unsubscribe() }
})
test('logout403 no anuncia cierre ni invalida la identidad', async () => {
    const listener = vi.fn(), unsubscribe = subscribeAuthInvalidated(listener)
    try {
        fetch.mockResolvedValueOnce(reply(csrf('csrf'))).mockResolvedValueOnce(reply({ codigo: 'CSRF_INVALIDO' }, 403))
        await expect(logout()).rejects.toMatchObject({ status: 403 })
        expect(listener).not.toHaveBeenCalled(); expect(isAuthBusy()).toBe(false)
    } finally { unsubscribe() }
})
test('respuesta perdida tras POSTauth deja identidad local no confirmada, no falso logout ni reintento', async () => {
    const listener = vi.fn(), unsubscribe = subscribeAuthInvalidated(listener)
    try {
        fetch.mockResolvedValueOnce(reply(csrf('csrf'))).mockRejectedValueOnce(new TypeError('offline'))
        await expect(logout()).rejects.toMatchObject({ kind: 'network' })
        expect(listener).toHaveBeenCalledWith({ reason: 'auth_no_confirmada' }); expect(fetch).toHaveBeenCalledTimes(2)
    } finally { unsubscribe() }
})
test('DTOlogin corrupto se rechaza y no se publica una identidad ficticia', async () => {
    const listener = vi.fn(), unsubscribe = subscribeAuthInvalidated(listener)
    try {
        for (const data of [{ ...user, username: ['admin.demo'] }, { ...user, id: Number.MAX_SAFE_INTEGER + 1 }, { ...user, rol: 'INVITADO' }, { ...user, expiraEn: '2026-02-30T10:00:00Z' }]) {
            fetch.mockResolvedValueOnce(reply(csrf('csrf'))).mockResolvedValueOnce(reply(data))
            await expect(login(credentials)).rejects.toMatchObject({ kind: 'protocol', codigo: 'RESPUESTA_INVALIDA' })
        }
        expect(listener).toHaveBeenCalledTimes(4)
    } finally { unsubscribe() }
})
test('getMe503 no se convierte en401 ni invalida identidad', async () => {
    const listener = vi.fn(), unsubscribe = subscribeAuthInvalidated(listener)
    try {
        fetch.mockResolvedValueOnce(reply({ codigo: 'SERVICIO_NO_DISPONIBLE' }, 503))
        await expect(getMe()).rejects.toMatchObject({ status: 503, codigo: 'SERVICIO_NO_DISPONIBLE' })
        expect(listener).not.toHaveBeenCalled(); expect(fetch).toHaveBeenCalledOnce()
    } finally { unsubscribe() }
})
test('abort con motivo personalizado tras POST también deja resultado no confirmado', async () => {
    const controller = new AbortController(), listener = vi.fn(), unsubscribe = subscribeAuthInvalidated(listener)
    const reason = new Error('cancelación de consumidor')
    try {
        fetch.mockResolvedValueOnce(reply(csrf('csrf'))).mockImplementationOnce(() => new Promise((resolve, reject) => {
            controller.signal.addEventListener('abort', () => reject(controller.signal.reason), { once: true })
        }))
        const pending = logout({ signal: controller.signal })
        await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(2))
        controller.abort(reason)
        await expect(pending).rejects.toBe(reason)
        expect(listener).toHaveBeenCalledWith({ reason: 'auth_no_confirmada' }); expect(isAuthBusy()).toBe(false)
    } finally { unsubscribe() }
})
test('cancelación previa no abre transición ni realiza peticiones', async () => {
    const controller = new AbortController(); controller.abort()
    await expect(login(credentials, { signal: controller.signal })).rejects.toMatchObject({ name: 'AbortError' })
    expect(isAuthBusy()).toBe(false); expect(fetch).not.toHaveBeenCalled()
})
