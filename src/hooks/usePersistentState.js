import { useEffect, useState } from 'react'
import { getItem, setItem } from '../lib/store'

export function usePersistentState(key, initialValue) {
  const [value, setValue] = useState(initialValue)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    getItem(key, initialValue)
      .then((stored) => {
        if (!cancelled) setValue(stored)
      })
      .catch(() => {
        if (!cancelled) setValue(initialValue)
      })
      .finally(() => {
        if (!cancelled) setReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [key])

  useEffect(() => {
    if (!ready) return
    setItem(key, value).catch(() => {})
  }, [key, value, ready])

  return [value, setValue, ready]
}
