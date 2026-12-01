import { useEffect, useState } from 'react'

// Sólo lecturas; no caché entre montajes/cuentas ni reintentos de mutaciones.
export function useOrderRead(load) {
  const [result, setResult] = useState({ status: 'loading', data: null, error: null })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    load({ signal: controller.signal }).then((data) => {
      if (!controller.signal.aborted) setResult({ status: 'success', data, error: null })
    }).catch((error) => {
      if (!controller.signal.aborted) setResult({ status: 'error', data: null, error })
    })
    return () => controller.abort()
  }, [load, attempt])
  const retry = () => { setResult({ status: 'loading', data: null, error: null }); setAttempt((value) => value + 1) }
  return { ...result, retry }
}
