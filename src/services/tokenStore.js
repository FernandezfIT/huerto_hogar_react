// Implementacion temporal para la Ruta B.
// C reemplazara este modulo por la version oficial con la misma interfaz.

let accessToken = null
const listeners = new Set()

export function getAccessToken() {
  return accessToken
}

export function setAccessToken(token) {
  if (typeof token !== 'string' || token.trim() === '') {
    throw new Error('El token no puede estar vacio.')
  }

  accessToken = token
}

export function clearAccessToken() {
  accessToken = null
}

export function subscribeAuthInvalidated(callback) {
  listeners.add(callback)

  return () => {
    listeners.delete(callback)
  }
}

export function invalidateAuth() {
  accessToken = null
  listeners.forEach((callback) => {
    try {
      callback()
    } catch {
      // Un suscriptor defectuoso no debe romper a los demas.
    }
  })
}