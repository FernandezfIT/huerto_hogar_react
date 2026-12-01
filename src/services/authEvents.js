// Sólo coordinación local: nunca identidad, rol, JWT o contraseñas.
const listeners = new Set()
let generation = 0
let transition = null

export function subscribeAuthInvalidated(callback) {
    listeners.add(callback)
    return () => listeners.delete(callback)
}

export function getAuthGeneration() { return generation }
export function isAuthTransitionInProgress() { return transition !== null }

export function beginAuthTransition() {
    if (transition !== null) return null
    transition = Symbol('auth-transition')
    generation += 1
    return transition
}

export function endAuthTransition(ticket) {
    if (transition !== ticket) return false
    transition = null
    generation += 1
    return true
}

export function invalidateAuth({ reason = 'no_autenticado', expectedGeneration } = {}) {
    if (expectedGeneration !== undefined && expectedGeneration !== generation) return false
    generation += 1
    for (const callback of [...listeners]) {
        // Un consumidor no altera el resultado HTTP ni impide notificar a otros.
        try { callback({ reason }) } catch { /* El estado de cada consumidor pertenece a su dueño. */ }
    }
    return true
}
