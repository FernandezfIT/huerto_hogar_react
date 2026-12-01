import { expect, test, vi } from 'vitest'
import { beginAuthTransition, endAuthTransition, getAuthGeneration, invalidateAuth, subscribeAuthInvalidated } from './authEvents'

test('exclusión sólo se libera con su ticket y no almacena credenciales', () => {
    const before = getAuthGeneration(), ticket = beginAuthTransition()
    expect(typeof ticket).toBe('symbol'); expect(beginAuthTransition()).toBeNull()
    expect(endAuthTransition(Symbol('ajeno'))).toBe(false)
    expect(endAuthTransition(ticket)).toBe(true); expect(getAuthGeneration()).toBe(before + 2)
})
test('invalidación antigua no cambia generación ni llama consumidores', () => {
    const listener = vi.fn(), unsubscribe = subscribeAuthInvalidated(listener), before = getAuthGeneration()
    try {
        expect(invalidateAuth({ expectedGeneration: before - 1 })).toBe(false)
        expect(getAuthGeneration()).toBe(before); expect(listener).not.toHaveBeenCalled()
    } finally { unsubscribe() }
})
test('un listener defectuoso no impide otro ni filtra su excepción al cliente', () => {
    const bad = subscribeAuthInvalidated(() => { throw new Error('fallo de consumidor') })
    const listener = vi.fn(), unsubscribe = subscribeAuthInvalidated(listener)
    try {
        expect(() => invalidateAuth({ reason: 'logout' })).not.toThrow()
        expect(listener).toHaveBeenCalledWith({ reason: 'logout' })
        unsubscribe(); invalidateAuth(); expect(listener).toHaveBeenCalledOnce()
    } finally { bad(); unsubscribe() }
})
