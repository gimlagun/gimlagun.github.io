import { useEffect, useState } from 'react'
import { readJson, writeJson } from '../lib/storage'

/**
 * `useState` that survives reloads. The value is JSON-serialized into browser
 * storage under the gimlagun namespace. `key` is expected to stay stable for
 * the lifetime of the component.
 */
export function useStoredState<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(() => readJson(key, initialValue))

  useEffect(() => {
    writeJson(key, value)
  }, [key, value])

  return [value, setValue] as const
}
