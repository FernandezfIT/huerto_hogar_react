// Implementacion temporal para la Ruta B.
// C reemplazara este modulo por la version oficial con la misma interfaz.

export class ApiError extends Error {
  constructor(status, codigo, message, kind = 'http') {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.codigo = codigo
    this.kind = kind
  }
}

export async function request(path, { method = 'GET', body, signal, auth = false } = {}) {
  if (typeof path !== 'string' || !path.startsWith('/')) {
    throw new ApiError(0, 'RUTA_INVALIDA', 'La ruta debe comenzar con /.', 'protocol')
  }

  const url = `/api/v1${path}`

  const headers = {}
  let requestBody

  if (body !== undefined && body !== null) {
    headers['Content-Type'] = 'application/json'
    requestBody = JSON.stringify(body)
  }

  if (auth) {
    const { getAccessToken } = await import('./tokenStore.js')
    const token = getAccessToken()

    if (!token) {
      throw new ApiError(401, 'NO_AUTENTICADO', 'Debes iniciar sesion.', 'http')
    }

    headers.Authorization = `Bearer ${token}`
  }

  let response

  try {
    response = await fetch(url, {
      method,
      headers,
      body: requestBody,
      signal,
      credentials: 'omit',
    })
  } catch (error) {
    if (error && error.name === 'AbortError') {
      throw error
    }

    throw new ApiError(0, 'RED', 'No se pudo conectar con el servidor.', 'network')
  }

  if (response.status === 204) {
    return undefined
  }

  let data

  try {
    data = await response.json()
  } catch {
    throw new ApiError(response.status, 'PROTOCOLO', 'Respuesta no valida del servidor.', 'protocol')
  }

  if (!response.ok) {
    throw new ApiError(
      response.status,
      data && data.codigo ? data.codigo : 'ERROR_HTTP',
      data && data.mensaje ? data.mensaje : 'Error de servidor.',
      'http',
    )
  }

  return data
}