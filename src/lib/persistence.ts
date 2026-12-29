import { readAllRaw, readJson, readRaw, removeStored, writeJson } from './storage'

/**
 * What was wrong with a stored value. Kept as a code, not a sentence, so the
 * interface translates it.
 */
export type QuarantineReason = 'invalid-json' | 'invalid-shape' | 'invalid-items'

/** An unreadable stored value, preserved verbatim before anything overwrites it. */
export type QuarantinedData = {
  key: string
  at: string
  reason: QuarantineReason
  raw: string
}

const QUARANTINE_KEY = 'quarantine'

/** Old entries are dropped beyond this; they are copies, the latest matter most. */
const MAX_QUARANTINE_ENTRIES = 10

function isQuarantinedData(value: unknown): value is QuarantinedData {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const entry = value as Record<string, unknown>
  return (
    typeof entry.key === 'string' &&
    typeof entry.at === 'string' &&
    typeof entry.raw === 'string' &&
    (entry.reason === 'invalid-json' ||
      entry.reason === 'invalid-shape' ||
      entry.reason === 'invalid-items')
  )
}

/** Copies of stored values that could not be read, newest first. */
export function readQuarantine(): QuarantinedData[] {
  const stored = readJson<unknown>(QUARANTINE_KEY, [])
  return Array.isArray(stored) ? stored.filter(isQuarantinedData) : []
}

/** Preserves a raw value before it is dropped from the app's view. Never throws. */
export function quarantine(key: string, raw: string, reason: QuarantineReason): void {
  const existing = readQuarantine()

  if (existing.some((entry) => entry.key === key && entry.raw === raw)) {
    return
  }

  const entry: QuarantinedData = { key, at: new Date().toISOString(), reason, raw }
  writeJson(QUARANTINE_KEY, [entry, ...existing].slice(0, MAX_QUARANTINE_ENTRIES))
}

export function clearQuarantine(): void {
  removeStored(QUARANTINE_KEY)
}

function parseStored(raw: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(raw) as unknown }
  } catch {
    return { ok: false }
  }
}

/**
 * Reads a stored JSON value and decodes it to the current shape. When the value
 * is unreadable it is quarantined and `fallback` is returned, so stale data can
 * never reach a component.
 */
export function readValidated<T>(
  key: string,
  decode: (value: unknown) => T | null,
  fallback: T,
): T {
  const raw = readRaw(key)
  if (raw === null) {
    return fallback
  }

  const parsed = parseStored(raw)
  if (!parsed.ok) {
    quarantine(key, raw, 'invalid-json')
    return fallback
  }

  try {
    const value = decode(parsed.value)
    if (value !== null) {
      return value
    }
  } catch {
    // A decoder can only throw on a malformed value: treat it as invalid.
  }

  quarantine(key, raw, 'invalid-shape')
  return fallback
}

/**
 * Reads a stored JSON array through `upgrade`, which gives each value in the current shape, or
 * null when nothing can read it. The values that are already current come back as they are, so
 * reading stays cheap. The ones that cannot be read are quarantined: one stale routine never hides
 * the rest.
 */
export function readUpgradedList<T>(key: string, upgrade: (value: unknown) => T | null): T[] {
  const raw = readRaw(key)
  if (raw === null) {
    return []
  }

  const parsed = parseStored(raw)
  if (!parsed.ok) {
    quarantine(key, raw, 'invalid-json')
    return []
  }

  if (!Array.isArray(parsed.value)) {
    quarantine(key, raw, 'invalid-shape')
    return []
  }

  const valid: T[] = []
  const invalid: unknown[] = []

  for (const item of parsed.value) {
    let upgraded: T | null = null
    try {
      upgraded = upgrade(item)
    } catch {
      upgraded = null
    }

    if (upgraded === null) {
      invalid.push(item)
    } else {
      valid.push(upgraded)
    }
  }

  if (invalid.length > 0) {
    quarantine(key, JSON.stringify(invalid), 'invalid-items')
  }

  return valid
}

/** Reads a stored JSON array, keeping the entries that match the current shape. */
export function readValidatedList<T>(key: string, isItem: (value: unknown) => value is T): T[] {
  return readUpgradedList(key, (value) => (isItem(value) ? value : null))
}

function downloadJson(filename: string, value: unknown): void {
  if (typeof document === 'undefined') {
    return
  }

  const blob = new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')

  anchor.href = url
  anchor.download = filename
  anchor.click()

  URL.revokeObjectURL(url)
}

function datedFilename(prefix: string): string {
  return `${prefix}-${new Date().toISOString().slice(0, 10)}.json`
}

/** Downloads every stored value verbatim, for recovery even when the app can't render. */
export function downloadRawData(): void {
  downloadJson(datedFilename('gimlagun-raw-data'), readAllRaw())
}

/** Downloads the quarantined copies only. */
export function downloadQuarantinedData(): void {
  downloadJson(datedFilename('gimlagun-quarantine'), readQuarantine())
}
