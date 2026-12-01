import { ApiError, getCsrfToken, request, resetCsrfToken } from './httpClient'
import { beginAuthTransition, endAuthTransition, getAuthGeneration, invalidateAuth, isAuthTransitionInProgress } from './authEvents'
import { assertAuthGeneration, authBusy, beginProtectedRead, identity, invalidResponse } from './serviceContracts'

export function getCsrf(options) { return getCsrfToken(options) }
export function isAuthBusy() { return isAuthTransitionInProgress() }

function uncertain(error) {
    return error?.name === 'AbortError' || error?.kind === 'network' || error?.kind === 'protocol' || error?.status >= 500
}

async function mutate(path, { body, signal, auth = false, changesIdentity = false, logout = false }) {
    signal?.throwIfAborted()
    const ticket = beginAuthTransition()
    if (ticket === null) throw authBusy()
    const generation = getAuthGeneration()
    let dispatched = false
    let notification
    if (changesIdentity) resetCsrfToken()
    try {
        await getCsrfToken({ signal })
        signal?.throwIfAborted()
        assertAuthGeneration(generation)
        dispatched = true
        const data = await request(path, { method: 'POST', body, signal, auth })
        assertAuthGeneration(generation)
        if (logout) {
            if (data !== undefined) throw invalidResponse()
            notification = 'logout'
            return undefined
        }
        return identity(data)
    } catch (error) {
        if (dispatched && (signal?.aborted || uncertain(error))) notification = 'auth_no_confirmada'
        throw error
    } finally {
        if (changesIdentity || notification) resetCsrfToken()
        endAuthTransition(ticket)
        if (notification) invalidateAuth({ reason: notification })
    }
}

export async function login(credentials, { signal } = {}) {
    if (typeof credentials?.username !== 'string' || typeof credentials?.password !== 'string') {
        throw new ApiError('Se requieren username y password.', { codigo: 'ENTRADA_INVALIDA', kind: 'protocol' })
    }
    return mutate('/auth/login', { body: { username: credentials.username, password: credentials.password }, signal, changesIdentity: true })
}

export async function getMe({ signal } = {}) {
    const generation = beginProtectedRead()
    const data = await request('/usuarios/me', { signal, auth: true })
    assertAuthGeneration(generation)
    return identity(data)
}

export function renovar({ signal } = {}) {
    return mutate('/auth/renovar', { signal, auth: true })
}

export function logout({ signal } = {}) {
    // Público por autorización: también debe limpiar una cookie vencida. CSRF sigue obligatorio.
    return mutate('/auth/logout', { signal, changesIdentity: true, logout: true })
}
