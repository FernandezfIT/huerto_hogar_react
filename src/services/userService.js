// Implementacion temporal para la Ruta B.
// C reemplazara este modulo por la version oficial con la misma interfaz.

import { request } from './httpClient.js'

export async function getUsers({ signal } = {}) {
  return request('/usuarios', { signal, auth: true })
}