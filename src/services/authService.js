// Implementacion temporal para la Ruta B.
// C reemplazara este modulo por la version oficial con la misma interfaz.

import { clearAccessToken, getAccessToken, setAccessToken } from './tokenStore.js'
import { request } from './httpClient.js'

const USUARIOS_DEMO = [
  { id: 1, username: 'admin', rol: 'ADMIN' },
  { id: 2, username: 'cliente', rol: 'CLIENTE' },
]

export async function login(username, password) {
  if (typeof username !== 'string' || username.trim() === '') {
    throw new Error('Usuario invalido.')
  }

  if (typeof password !== 'string' || password === '') {
    throw new Error('Contrasena invalida.')
  }

  // Simulacion controlada hasta que C entregue el endpoint real.
  const usuario = USUARIOS_DEMO.find((item) => item.username === username.trim())

  if (!usuario || password !== 'demo123') {
    throw new Error('Credenciales incorrectas.')
  }

  setAccessToken(`token-demo-${usuario.username}`)
  return usuario
}

export async function getMe() {
  const token = getAccessToken()

  if (!token) {
    throw new Error('No autenticado.')
  }

  const username = token.replace('token-demo-', '')
  const usuario = USUARIOS_DEMO.find((item) => item.username === username)

  if (!usuario) {
    throw new Error('No autenticado.')
  }

  return usuario
}

export function logout() {
  clearAccessToken()
}