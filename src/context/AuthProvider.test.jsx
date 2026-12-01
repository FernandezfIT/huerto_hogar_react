import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { AuthProvider } from './AuthProvider'
import { useAuth } from '../hooks/useAuth'
import { invalidateAuth } from '../services/authEvents'

const sdk = vi.hoisted(() => ({ getMe: vi.fn(), login: vi.fn(), logout: vi.fn(), renovar: vi.fn(), isAuthBusy: vi.fn() }))
vi.mock('../services/authService', () => sdk)
const admin = { id: 1, username: 'admin.demo', rol: 'ADMIN', expiraEn: '2026-12-01T20:00:00Z' }
const client = { ...admin, id: 3, username: 'cliente.demo', rol: 'CLIENTE' }
const failure = (status, kind = 'http') => Object.assign(new Error('Fallo de fixture'), { status, kind })
function deferred() { let resolve, reject; const promise = new Promise((yes, no) => { resolve = yes; reject = no }); return { promise, resolve, reject } }
const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>
async function ready() { const hook = renderHook(useAuth, { wrapper }); await waitFor(() => expect(hook.result.current.status).toBe('authenticated')); return hook }
beforeEach(() => { vi.resetAllMocks(); sdk.isAuthBusy.mockReturnValue(false); sdk.getMe.mockResolvedValue(admin) })

test('bootstrap siempre consulta getMe sin depender de un token JS; espera antes de confirmar', async () => {
  const pending = deferred(); sdk.getMe.mockReturnValueOnce(pending.promise)
  const { result } = renderHook(useAuth, { wrapper })
  expect(result.current.status).toBe('loading'); expect(result.current.user).toBeNull()
  expect(sdk.getMe).toHaveBeenCalledWith({ signal: expect.any(AbortSignal) })
  await act(async () => pending.resolve(admin))
  expect(result.current.user).toEqual(admin)
})
test('401 en bootstrap confirma invitado', async () => {
  sdk.getMe.mockRejectedValueOnce(failure(401))
  const { result } = renderHook(useAuth, { wrapper })
  await waitFor(() => expect(result.current.status).toBe('anonymous'))
  expect(result.current.error).toBeNull()
})
test('503 es estado recuperable, no invitado; revalidación explícita sólo GET', async () => {
  sdk.getMe.mockRejectedValueOnce(failure(503))
  const { result } = renderHook(useAuth, { wrapper })
  await waitFor(() => expect(result.current.status).toBe('error'))
  await act(async () => result.current.refreshIdentity())
  expect(result.current.user).toEqual(admin); expect(sdk.getMe).toHaveBeenCalledTimes(2)
  expect(sdk.login).not.toHaveBeenCalled(); expect(sdk.logout).not.toHaveBeenCalled()
})
test('login adapta firma C4 y descarta un getMe200 antiguo aunque ignore abort', async () => {
  const old = deferred(); sdk.getMe.mockReturnValueOnce(old.promise); sdk.login.mockResolvedValue(client)
  const { result } = renderHook(useAuth, { wrapper })
  const oldSignal = sdk.getMe.mock.calls[0][0].signal
  await act(async () => result.current.login('cliente.demo', 'fixture-only'))
  expect(oldSignal.aborted).toBe(true)
  expect(sdk.login).toHaveBeenCalledWith({ username: 'cliente.demo', password: 'fixture-only' }, { signal: expect.any(AbortSignal) })
  await act(async () => old.resolve(admin))
  expect(result.current.user).toEqual(client); expect(result.current.status).toBe('authenticated')
})
test('AbortError de bootstrap anterior no borra un login nuevo', async () => {
  const old = deferred(); sdk.getMe.mockReturnValueOnce(old.promise); sdk.login.mockResolvedValue(client)
  const { result } = renderHook(useAuth, { wrapper })
  await act(async () => result.current.login('cliente.demo', 'fixture-only'))
  await act(async () => old.reject(new DOMException('Obsoleto', 'AbortError')))
  expect(result.current.user).toEqual(client)
})
test('login401 no borra una identidad anterior confirmada', async () => {
  const { result } = await ready(); sdk.login.mockRejectedValueOnce(failure(401))
  await act(async () => { await expect(result.current.login('cliente.demo', 'fixture-only')).rejects.toMatchObject({ status: 401 }) })
  expect(result.current.user).toEqual(admin); expect(result.current.status).toBe('authenticated')
})
test('logout espera el204 y no anuncia cierre mientras el POST está pendiente', async () => {
  const { result } = await ready(); const post = deferred(); sdk.logout.mockReturnValueOnce(post.promise)
  let pending
  act(() => { pending = result.current.logout() })
  expect(result.current.busy).toBe(true); expect(result.current.status).toBe('loading')
  await act(async () => { post.resolve(undefined); await pending })
  expect(result.current.status).toBe('anonymous'); expect(result.current.busy).toBe(false)
})
test('logout403 no finge sesión cerrada', async () => {
  const { result } = await ready(); sdk.logout.mockRejectedValueOnce(failure(403))
  await act(async () => { await expect(result.current.logout()).rejects.toMatchObject({ status: 403 }) })
  expect(result.current.user).toEqual(admin)
})
test('auth_no_confirmada oculta identidad; no repite POST y ofrece reconciliar con getMe', async () => {
  const { result } = await ready()
  sdk.logout.mockImplementationOnce(async () => { invalidateAuth({ reason: 'auth_no_confirmada' }); throw failure(0, 'network') })
  await act(async () => { await expect(result.current.logout()).rejects.toMatchObject({ kind: 'network' }) })
  expect(result.current.status).toBe('error'); expect(result.current.user).toBeNull(); expect(result.current.error.message).toMatch(/no está confirmado/i)
  expect(sdk.getMe).toHaveBeenCalledOnce(); expect(sdk.logout).toHaveBeenCalledOnce()
  sdk.getMe.mockResolvedValueOnce(client)
  await act(async () => result.current.refreshIdentity())
  expect(result.current.user).toEqual(client); expect(sdk.logout).toHaveBeenCalledOnce()
})
test('el Provider tampoco encola una segunda mutación o una revalidación durante POST', async () => {
  const { result } = await ready(); const post = deferred(); sdk.login.mockReturnValueOnce(post.promise)
  let pending; act(() => { pending = result.current.login('cliente.demo', 'fixture-only') })
  await act(async () => {
    await expect(result.current.logout()).rejects.toMatchObject({ codigo: 'AUTENTICACION_EN_CURSO' })
    await result.current.refreshIdentity()
  })
  expect(sdk.logout).not.toHaveBeenCalled(); expect(sdk.getMe).toHaveBeenCalledOnce()
  await act(async () => { post.resolve(client); await pending })
})
test('evento no_autenticado elimina vista anterior y una lectura tardía no la restaura', async () => {
  const { result } = await ready(); const read = deferred(); sdk.getMe.mockReturnValueOnce(read.promise)
  act(() => { void result.current.refreshIdentity() })
  act(() => invalidateAuth())
  await act(async () => read.resolve(admin))
  expect(result.current.status).toBe('anonymous'); expect(result.current.user).toBeNull()
})
test('focus revalida y desmontar aborta la lectura; StrictMode no recupera respuestas canceladas', async () => {
  const { result, unmount } = renderHook(useAuth, { wrapper, reactStrictMode: true })
  await waitFor(() => expect(result.current.status).toBe('authenticated'))
  expect(sdk.getMe).toHaveBeenCalledTimes(2)
  expect(sdk.getMe.mock.calls[0][0].signal.aborted).toBe(true)
  const read = deferred(); sdk.getMe.mockReturnValueOnce(read.promise)
  act(() => window.dispatchEvent(new Event('focus')))
  const signal = sdk.getMe.mock.calls.at(-1)[0].signal
  unmount(); expect(signal.aborted).toBe(true)
  await act(async () => read.resolve(client))
})
