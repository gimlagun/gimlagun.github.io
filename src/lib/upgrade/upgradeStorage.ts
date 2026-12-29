import { readAllRaw, readJson, readRaw, removeStored, restoreAllRaw, writeJson } from '../storage'
import { loadSyncState, saveSyncState } from '../syncState'
import { isRecord } from '../validators'
import { isOldActiveWorkout } from './oldModel'
import { convertedItems, upgradeMeta, type UpgradedItem } from './upgradeMeta'
import { upgradeList, upgradeRoutine, upgradeSession } from './upgradeRecords'
import { sessionFromOldWorkout } from './upgradeWorkout'

/**
 * Brings what the device stores to the new block model, once, when the app starts and before
 * anything reads storage (`docs/workout-model-v2.md`, Existing data). Everything is written
 * together or not at all: a refused write puts every value back. Values nothing can read stay
 * where they are, so the normal reading sets them aside later.
 */

const ROUTINES_KEY = 'routines'
const SESSIONS_KEY = 'sessions'
const ACTIVE_WORKOUT_KEY = 'active-workout'
const LANGUAGE_KEY = 'lang'

const languages = ['en', 'es', 'eu']

/** The language exercise names were shown in: the one picked, or the browser's, or English. */
function appLanguage(): string {
  const stored = readJson<unknown>(LANGUAGE_KEY, null)
  if (typeof stored === 'string' && languages.includes(stored)) {
    return stored
  }

  const preferences = typeof navigator === 'undefined' ? [] : navigator.languages
  for (const preference of preferences) {
    const [code = ''] = preference.toLowerCase().split('-')
    if (languages.includes(code)) {
      return code
    }
  }

  return 'en'
}

function parse(raw: string | null): unknown {
  if (raw === null) {
    return undefined
  }

  try {
    return JSON.parse(raw) as unknown
  } catch {
    return undefined
  }
}

type Upgraded = { list: unknown[]; items: UpgradedItem[] }

/** The list with every old record converted, or null when it holds nothing old. */
function upgradeStoredList(
  raw: string | null,
  upgrade: (value: unknown) => unknown,
): Upgraded | null {
  const stored = parse(raw)
  if (!Array.isArray(stored)) {
    return null
  }

  const { merged, changed } = upgradeList(stored as unknown[], upgrade)
  if (!changed) {
    return null
  }

  const items = convertedItems(stored as unknown[], merged)
  return { list: merged, items }
}

export function upgradeStoredData(): 'nothing' | 'done' | 'failed' {
  const active = parse(readRaw(ACTIVE_WORKOUT_KEY))
  const isOldWorkout = isOldActiveWorkout(active)

  const routines = upgradeStoredList(readRaw(ROUTINES_KEY), upgradeRoutine)
  let sessions = upgradeStoredList(readRaw(SESSIONS_KEY), upgradeSession)

  if (!routines && !sessions && !isOldWorkout) {
    return 'nothing'
  }

  // The workout goes when its sets are in history, or when there are none to keep. With a
  // sessions value that is not a list there is no place for them: it stays where it is.
  let removeWorkout = isOldWorkout
  if (isOldWorkout) {
    const session = sessionFromOldWorkout(active, appLanguage())
    const rawSessions = readRaw(SESSIONS_KEY)
    const stored = sessions ? sessions.list : parse(rawSessions)
    const list = Array.isArray(stored) ? (stored as unknown[]) : rawSessions === null ? [] : null

    if (session && list) {
      if (!list.some((item) => isRecord(item) && item.id === session.id)) {
        sessions = { list: [session, ...list], items: sessions?.items ?? [] }
      }
    } else if (session) {
      removeWorkout = false
    }
  }

  const previous = readAllRaw()
  const stored = (() => {
    try {
      if (routines && !writeJson(ROUTINES_KEY, routines.list)) {
        return false
      }
      if (sessions && !writeJson(SESSIONS_KEY, sessions.list)) {
        return false
      }
      if (removeWorkout) {
        removeStored(ACTIVE_WORKOUT_KEY)
      }

      const state = loadSyncState()
      if (state && (routines || sessions)) {
        // The cloud file still has the old format, so the next sync uploads the converted data
        // once. Converting is not an edit: the entries keep their change time.
        const meta = upgradeMeta(state.meta, {
          routines: routines?.items,
          sessions: sessions?.items,
        })
        return saveSyncState({ ...state, meta, dirty: true })
      }

      return true
    } catch {
      return false
    }
  })()

  if (!stored) {
    restoreAllRaw(previous)
    return 'failed'
  }

  return removeWorkout || routines || sessions ? 'done' : 'nothing'
}
