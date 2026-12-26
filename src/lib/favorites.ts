import { readJson, removeStored, writeJson } from './storage'

const FAVORITES_KEY = 'favoriteExercises'

/**
 * Exercise keys (see `exerciseKey`) the user starred. Stored as plain strings
 * so the list survives catalog and name changes.
 */
export function loadFavoriteExerciseKeys(): string[] {
  const stored = readJson<unknown>(FAVORITES_KEY, [])
  return Array.isArray(stored) ? stored.filter((key): key is string => typeof key === 'string') : []
}

export function saveFavoriteExerciseKeys(keys: readonly string[]): boolean {
  return writeJson(FAVORITES_KEY, keys)
}

export function clearFavoriteExerciseKeys(): void {
  removeStored(FAVORITES_KEY)
}

/** Adds or removes one key, returning the new list. */
export function toggleFavoriteExerciseKey(keys: readonly string[], key: string): string[] {
  return keys.includes(key) ? keys.filter((entry) => entry !== key) : [...keys, key]
}
