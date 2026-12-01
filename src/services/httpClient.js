import { getAuthGeneration, invalidateAuth } from './authEvents'

const BASE = '/api/v1'
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])
const METHODS = new Set([...SAFE_METHODS, 'POST', 'PUT', 'PATCH', 'DELETE'])
let csrfPromise = null
let csrfGeneration = 0

export class ApiError extends Error {
    constructor(message, { status = 0, codigo = 'ERROR_API', kind = 'http' } = {}) {
        super(message)
        this.name = 'ApiError'
        this.status = status
        this.codigo = codigo
        this.kind = kind
    }
}

function protocol(message, status = 0) {
    return new ApiError(message, { status, codigo: 'RESPUESTA_INVALIDA', kind: 'protocol' })
}

function validatePath(path) {
    if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//') || /[\\#]/.test(path) || [...path].some((char) => char.codePointAt(0) <= 32)) {
        throw protocol('La ruta debe ser relativa a la API.')
    }
    // Evitar que normalización URL/IDs codificados permitan salir del prefijo.
    for (const part of path.split('?')[0].split('/')) {
        let decoded
        try { decoded = decodeURIComponent(part) } catch { throw protocol('Ruta inválida.') }
        if (decoded === '.' || decoded === '..' || /[/\\]/.test(decoded) || [...decoded].some((char) => char.codePointAt(0) < 32)) {
            throw protocol('Ruta inválida.')
        }
    }
}

async function perform(path, { method = 'GET', body, signal, auth = false, csrf, authGeneration } = {}) {
    let responseGeneration = authGeneration
    const assertCurrent = () => {
        if (auth && responseGeneration !== getAuthGeneration()) throw new DOMException('La sesión cambió; descarta esta respuesta.', 'AbortError')
    }
    signal?.throwIfAborted()
    assertCurrent()
    const headers = { Accept: 'application/json' }
    let payload
    if (body !== undefined) {
        headers['Content-Type'] = 'application/json'
        try { payload = JSON.stringify(body) } catch { throw protocol('No se pudieron serializar los datos.') }
    }
    if (csrf) headers[csrf.headerName] = csrf.token

    let response
    try {
        response = await fetch(`${BASE}${path}`, {
            method, headers, ...(payload === undefined ? {} : { body: payload }), signal,
            credentials: 'same-origin', mode: 'same-origin', redirect: 'error',
        })
    } catch (error) {
        if (signal?.aborted || error?.name === 'AbortError') throw error
        assertCurrent()
        throw new ApiError('No se pudo conectar con el servidor.', { codigo: 'ERROR_RED', kind: 'network' })
    }

    signal?.throwIfAborted()
    assertCurrent()
    if (response.status === 401 && auth) {
        resetCsrfToken()
        invalidateAuth({ expectedGeneration: responseGeneration })
        responseGeneration += 1 // Esta respuesta sí puede devolver su propio401, salvo otro cambio posterior.
    }
    if (response.ok && (response.status === 204 || method === 'HEAD')) return undefined

    const type = response.headers.get('content-type') ?? ''
    if (!/^application\/(?:[\w.+-]+\+)?json(?:;|$)/i.test(type)) {
        throw protocol('El servidor no devolvió JSON.', response.status)
    }
    let data
    try { data = await response.json() } catch {
        signal?.throwIfAborted()
        assertCurrent()
        throw protocol('El servidor devolvió JSON inválido.', response.status)
    }
    signal?.throwIfAborted()
    assertCurrent()
    if (!response.ok) {
        if (response.status === 403 && data?.codigo === 'CSRF_INVALIDO') resetCsrfToken()
        throw new ApiError(typeof data?.mensaje === 'string' ? data.mensaje : 'No se pudo completar la solicitud.', {
            status: response.status,
            codigo: typeof data?.codigo === 'string' ? data.codigo : 'ERROR_HTTP',
        })
    }
    return data
}

// Login/logout,401 actual oCSRF inválido descartan sólo la caché; nunca reintentan unPOST.
export function resetCsrfToken() {
    csrfPromise = null
    csrfGeneration += 1
}

function withAbort(promise, signal) {
    if (!signal) return promise
    signal.throwIfAborted()
    return new Promise((resolve, reject) => {
        const abort = () => reject(signal.reason)
        signal.addEventListener('abort', abort, { once: true })
        promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort))
    })
}

export async function getCsrfToken({ signal } = {}) {
    signal?.throwIfAborted()
    if (!csrfPromise) {
        const generation = csrfGeneration
        const pending = perform('/auth/csrf').then((data) => {
            if (generation !== csrfGeneration) throw new DOMException('El bootstrap CSRF quedó obsoleto.', 'AbortError')
            if (typeof data?.token !== 'string' || !data.token || data.token.length > 8192 || data.headerName !== 'X-XSRF-TOKEN') {
                throw protocol('Respuesta CSRF inválida.')
            }
            return { token: data.token, headerName: data.headerName }
        })
        csrfPromise = pending
        // Un bootstrap fallido permite un intento posterior, no repite la operación de negocio.
        pending.catch(() => { if (csrfPromise === pending) csrfPromise = null })
    }
    return withAbort(csrfPromise, signal)
}

/** Único transporte compartido; cookies del mismo origen, sin JWT en JavaScript ni reintentos. */
export async function request(path, { method = 'GET', body, signal, auth = false } = {}) {
    validatePath(path)
    const verb = typeof method === 'string' ? method.toUpperCase() : ''
    if (!METHODS.has(verb) || (SAFE_METHODS.has(verb) && body !== undefined)) throw protocol('Método/cuerpo no admitido.')
    signal?.throwIfAborted()
    const authGeneration = auth ? getAuthGeneration() : undefined
    const csrf = SAFE_METHODS.has(verb) ? undefined : await getCsrfToken({ signal })
    signal?.throwIfAborted()
    return perform(path, { method: verb, body, signal, auth, csrf, authGeneration })
}
