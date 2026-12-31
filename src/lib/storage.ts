const NAMESPACE = 'gimlagun'

function storageKey(key: string): string {
  return `${NAMESPACE}:${key}`
}

const writeListeners = new Set<(key: string) => void>()

/** Calls `listener` with the un-prefixed key after every successful write or removal. */
export function subscribeStorageWrites(listener: (key: string) => void): () => void {
  writeListeners.add(listener)
  return () => {
    writeListeners.delete(listener)
  }
}

function notifyWrite(key: string): void {
  for (const listener of [...writeListeners]) {
    listener(key)
  }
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
  } catch {
    // Quota exceeded or storage disabled: keep the app usable without persistence.
    return false
  }

  notifyWrite(key)
  return true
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

/** Replaces the whole namespace with values from `readAllRaw`, to undo a partial write. */
export function restoreAllRaw(values: Record<string, string>): void {
  const storage = getStorage()
  if (!storage) {
    return
  }

  try {
    // Remove first, so the previous values have the room they took before.
    for (const key of Object.keys(readAllRaw())) {
      storage.removeItem(storageKey(key))
    }
    for (const [key, value] of Object.entries(values)) {
      storage.setItem(storageKey(key), value)
    }
  } catch {
    // Storage became unavailable: there is nothing left to try.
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

/**
 * Text that lasts only as long as the browser tab, also when the page loads again. Null when there is
 * none or storage is unavailable.
 */
export function readForTab(key: string): string | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage.getItem(storageKey(key))
  } catch {
    return null
  }
}

export function writeForTab(key: string, value: string): void {
  try {
    window.sessionStorage.setItem(storageKey(key), value)
  } catch {
    // Without storage, it is forgotten when the page loads again.
  }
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
    return
  }

  notifyWrite(key)
}
