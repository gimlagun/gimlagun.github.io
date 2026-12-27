const WATCHED_KEYS = new Set([
  'gimlagun:routines',
  'gimlagun:sessions',
  'gimlagun:plans',
  'gimlagun:loggedResults',
  'gimlagun:favoriteExercises',
  'gimlagun:profile',
])

const listeners = new Set<() => void>()
let windowAttached = false

function onStorage(event: StorageEvent): void {
  if (event.key === null || WATCHED_KEYS.has(event.key)) {
    notifyDataReplaced()
  }
}

/** Tells mounted screens that the stored data was replaced under them (a sync, or another tab). */
export function notifyDataReplaced(): void {
  for (const listener of [...listeners]) {
    listener()
  }
}

export function subscribeDataReplaced(listener: () => void): () => void {
  listeners.add(listener)
  if (!windowAttached && typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage)
    windowAttached = true
  }

  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && windowAttached) {
      window.removeEventListener('storage', onStorage)
      windowAttached = false
    }
  }
}
