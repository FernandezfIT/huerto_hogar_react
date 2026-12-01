import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './authContext'
import { clearAccessToken, getAccessToken, subscribeAuthInvalidated } from '../services/tokenStore.js'
import { getMe, logout as logoutService } from '../services/authService.js'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [status, setStatus] = useState(getAccessToken() ? 'loading' : 'anonymous')

  const syncIdentity = useCallback(async () => {
    const token = getAccessToken()

    if (!token) {
      setUser(null)
      setStatus('anonymous')
      return
    }

    setStatus('loading')

    try {
      const identity = await getMe()
      setUser(identity)
      setStatus('authenticated')
    } catch {
      clearAccessToken()
      setUser(null)
      setStatus('anonymous')
    }
  }, [])

  useEffect(() => {
    syncIdentity()
  }, [syncIdentity])

  useEffect(() => {
    return subscribeAuthInvalidated(() => {
      setUser(null)
      setStatus('anonymous')
    })
  }, [])

  const login = useCallback(async (username, password) => {
    setStatus('loading')

    try {
      const identity = await (await import('../services/authService.js')).login(username, password)
      setUser(identity)
      setStatus('authenticated')
      return identity
    } catch (error) {
      setUser(null)
      setStatus('anonymous')
      throw error
    }
  }, [])

  const logout = useCallback(() => {
    logoutService()
    setUser(null)
    setStatus('anonymous')
  }, [])

  const value = useMemo(
    () => ({
      user,
      status,
      login,
      logout,
    }),
    [user, status, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}