const NAMESPACE = 'gimlagun'

function storageKey(key: string): string {
  return `${NAMESPACE}:${key}`
}

function getStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null
  }

  try {
    return window.localStorage ?? null
  } catch {
    return null
  }
}

/**
 * Reads a JSON value from browser storage. Returns `fallback` when the key is
 * missing, the stored value is not valid JSON, or storage is unavailable
 * (private mode, embedded webviews, SSR).
 */
export function readJson<T>(key: string, fallback: T): T {
  const storage = getStorage()
  if (!storage) {
    return fallback
  }

  try {
    const raw = storage.getItem(storageKey(key))
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

/**
 * Writes a JSON value. Returns false when nothing was stored (quota exceeded,
 * storage disabled), so callers never report a save that did not happen.
 */
export function writeJson<T>(key: string, value: T): boolean {
  const storage = getStorage()
  if (!storage) {
    return false
  }

  try {
    storage.setItem(storageKey(key), JSON.stringify(value))
    return true
  } catch {
    // Quota exceeded or storage disabled: keep the app usable without persistence.
    return false
  }
}

/** Raw string value of a key, before any parsing. Used to preserve unreadable data. */
export function readRaw(key: string): string | null {
  const storage = getStorage()
  if (!storage) {
    return null
  }

  try {
    return storage.getItem(storageKey(key))
  } catch {
    return null
  }
}

/** Every raw value in the app namespace, keyed without the prefix. */
export function readAllRaw(): Record<string, string> {
  const storage = getStorage()
  if (!storage) {
    return {}
  }

  const values: Record<string, string> = {}

  try {
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index)
      if (key?.startsWith(`${NAMESPACE}:`)) {
        values[key.slice(NAMESPACE.length + 1)] = storage.getItem(key) ?? ''
      }
    }
  } catch {
    // Keep whatever was read before storage became unavailable.
  }

  return values
}

export function removeStored(key: string): void {
  const storage = getStorage()
  if (!storage) {
    return
  }

  try {
    storage.removeItem(storageKey(key))
  } catch {
    // Nothing to clean up when storage is unavailable.
  }
}
