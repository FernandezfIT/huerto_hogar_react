import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AuthContext } from './authContext'
import { getMe, login as loginService, logout as logoutService, renovar as renovarService, isAuthBusy } from '../services/authService'
import { subscribeAuthInvalidated } from '../services/authEvents'
import { ApiError } from '../services/httpClient'

const initial = { user: null, status: 'loading', busy: false, error: null }
const anonymous = { user: null, status: 'anonymous', busy: false, error: null }
const unconfirmed = () => new Error('El resultado de autenticación no está confirmado. Revalida tu identidad antes de continuar.')

export function AuthProvider({ children }) {
  const [view, setView] = useState(initial)
  const latest = useRef(initial)
  const current = useRef(null)
  const alive = useRef(false)
  const uncertain = useRef(false)

  const publish = useCallback((next) => {
    if (!alive.current) return
    latest.current = next
    setView(next)
  }, [])

  const readIdentity = useCallback(async (operation) => {
    try {
      const identity = await getMe({ signal: operation.controller.signal })
      if (current.current !== operation || operation.controller.signal.aborted) return undefined
      publish({ user: identity, status: 'authenticated', busy: false, error: null })
      return identity
    } catch (error) {
      if (current.current !== operation || operation.controller.signal.aborted) return undefined
      if (error?.status === 401) publish(anonymous)
      else publish({ user: null, status: 'error', busy: false, error })
      return undefined
    } finally {
      if (current.current === operation) current.current = null
    }
  }, [publish])

  const refreshIdentity = useCallback(() => {
    // Revalidación sólo GET. No interrumpe ni reintenta una mutación auth.
    if (current.current?.mutation || isAuthBusy()) return Promise.resolve(undefined)
    current.current?.controller.abort()
    const operation = { controller: new AbortController(), mutation: false }
    current.current = operation
    publish(initial)
    return readIdentity(operation)
  }, [publish, readIdentity])

  useEffect(() => {
    alive.current = true
    const unsubscribe = subscribeAuthInvalidated(({ reason } = {}) => {
      if (reason === 'auth_no_confirmada') {
        uncertain.current = true
        publish({ user: null, status: 'error', busy: Boolean(current.current?.mutation), error: unconfirmed() })
      } else {
        publish({ ...anonymous, busy: Boolean(current.current?.mutation) })
      }
      if (!current.current?.mutation) {
        current.current?.controller.abort()
        current.current = null
      }
    })
    const operation = { controller: new AbortController(), mutation: false }
    current.current = operation
    // El estado inicial ya es loading. No se busca un token legible en JS.
    void readIdentity(operation)
    const onFocus = () => {
      if (latest.current.status !== 'loading') void refreshIdentity()
    }
    const onVisibility = () => { if (document.visibilityState === 'visible') onFocus() }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      alive.current = false
      unsubscribe()
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisibility)
      current.current?.controller.abort()
      current.current = null
    }
  }, [publish, readIdentity, refreshIdentity])

  const mutate = useCallback(async (kind, credentials) => {
    if (current.current?.mutation || isAuthBusy()) {
      throw new ApiError('Ya hay una operación de autenticación en curso.', { codigo: 'AUTENTICACION_EN_CURSO', kind: 'protocol' })
    }
    const previous = latest.current
    current.current?.controller.abort()
    const operation = { controller: new AbortController(), mutation: true, kind }
    current.current = operation
    uncertain.current = false
    publish({ user: null, status: 'loading', busy: true, error: null })
    try {
      const options = { signal: operation.controller.signal }
      const identity = kind === 'login' ? await loginService(credentials, options)
        : kind === 'logout' ? await logoutService(options) : await renovarService(options)
      if (current.current !== operation || operation.controller.signal.aborted) {
        throw new DOMException('Operación obsoleta.', 'AbortError')
      }
      publish(kind === 'logout' ? anonymous : { user: identity, status: 'authenticated', busy: false, error: null })
      return identity
    } catch (error) {
      if (current.current !== operation || operation.controller.signal.aborted) throw error
      if (uncertain.current || error?.kind === 'network' || error?.kind === 'protocol' || error?.status >= 500 || error?.name === 'AbortError') {
        publish({ user: null, status: 'error', busy: false, error: uncertain.current ? unconfirmed() : error })
      } else if ((kind === 'login' || error?.status === 403) && previous.status === 'authenticated') {
        // Credenciales equivocadas/CSRF no equivalen a logout de una cuenta anterior válida.
        publish({ ...previous, busy: false, error, failedAction: kind })
      } else if (error?.status === 401) publish(anonymous)
      else publish({ user: null, status: 'error', busy: false, error })
      throw error
    } finally {
      if (current.current === operation) current.current = null
    }
  }, [publish])

  const login = useCallback((username, password) => mutate('login', { username, password }), [mutate])
  const logout = useCallback(() => mutate('logout'), [mutate])
  const renovar = useCallback(() => mutate('renovar'), [mutate])
  const value = useMemo(() => ({ ...view, login, logout, renovar, refreshIdentity }), [view, login, logout, renovar, refreshIdentity])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
