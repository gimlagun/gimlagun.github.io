import type { LoggedResult } from './loggedResults'
import type { TrainingPlan } from './plans'
import type { Profile } from './profile'
import type { Routine, WorkoutSession } from './routines'
import { isRecord } from './validators'

export type SyncCollection =
  'routines' | 'sessions' | 'plans' | 'loggedResults' | 'favorites' | 'profile'

/** Content hash, change time (ms) and whether the item was deleted. */
export type ItemMeta = { h: string; t: number; d?: true }
export type SyncMeta = Record<SyncCollection, Record<string, ItemMeta>>

export type SyncData = {
  routines: Routine[]
  sessions: WorkoutSession[]
  plans: TrainingPlan[]
  loggedResults: LoggedResult[]
  /** Starred exercise keys; a favorite's id is its key. */
  favorites: string[]
  /** The user's profile: no item or one. */
  profile: Profile[]
}

export type SyncSnapshot = { data: SyncData; meta: SyncMeta }

export type ProtectedIds = Partial<Record<SyncCollection, ReadonlySet<string>>>

export const SYNC_COLLECTIONS: readonly SyncCollection[] = [
  'routines',
  'sessions',
  'plans',
  'loggedResults',
  'favorites',
  'profile',
]

/** cyrb53 over the JSON text: a small synchronous 53-bit hash, enough to tell edits apart. */
export function hashOf(value: unknown): string {
  const text = JSON.stringify(value) ?? ''
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57

  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index)
    h1 = Math.imul(h1 ^ code, 2654435761)
    h2 = Math.imul(h2 ^ code, 1597334677)
  }

  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507)
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507)
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909)

  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)
}

export function emptyMeta(): SyncMeta {
  return { routines: {}, sessions: {}, plans: {}, loggedResults: {}, favorites: {}, profile: {} }
}

export function emptyData(): SyncData {
  return { routines: [], sessions: [], plans: [], loggedResults: [], favorites: [], profile: [] }
}

function isItemMeta(value: unknown): value is ItemMeta {
  return (
    isRecord(value) &&
    typeof value.h === 'string' &&
    typeof value.t === 'number' &&
    Number.isFinite(value.t) &&
    (value.d === undefined || value.d === true)
  )
}

export function readSyncMeta(value: unknown): SyncMeta | null {
  if (!isRecord(value)) {
    return null
  }

  const meta = emptyMeta()
  for (const collection of SYNC_COLLECTIONS) {
    // Files and states written before the profile was synced have no entry for it.
    const entries = collection === 'profile' ? (value.profile ?? {}) : value[collection]
    if (!isRecord(entries) || !Object.values(entries).every(isItemMeta)) {
      return null
    }
    meta[collection] = entries as Record<string, ItemMeta>
  }

  return meta
}

/** Whether both hold the same entries. Their order depends on the device, so it never counts. */
export function sameMeta(a: SyncMeta, b: SyncMeta): boolean {
  return SYNC_COLLECTIONS.every((collection) => {
    const left = a[collection]
    const right = b[collection]
    const ids = Object.keys(left)

    return (
      ids.length === Object.keys(right).length &&
      ids.every((id) => {
        const l = left[id]
        const r = right[id]
        return l && r && l.h === r.h && l.t === r.t && l.d === r.d
      })
    )
  })
}

type Spec<T> = {
  id: (item: T) => string
  /** The item's own date, for an item no device has recorded yet. 0: it has none. */
  own: (item: T) => number
  /** When the item says it was last edited. */
  updated: (item: T) => number | null
  created: (item: T) => number
  /** `local` keeps this device's order; `newest` sorts by `sortDate`, newest first. */
  order: 'local' | 'newest'
  sortDate: (item: T) => number
}

function time(value: string): number {
  const parsed = Date.parse(value)
  return Number.isNaN(parsed) ? 0 : parsed
}

const SPECS: { [C in SyncCollection]: Spec<SyncData[C][number]> } = {
  routines: {
    id: (item) => item.id,
    own: (item) => time(item.updatedAt),
    updated: (item) => time(item.updatedAt),
    created: (item) => time(item.createdAt),
    order: 'local',
    sortDate: () => 0,
  },
  plans: {
    id: (item) => item.id,
    own: (item) => time(item.updatedAt),
    updated: (item) => time(item.updatedAt),
    created: (item) => time(item.createdAt),
    order: 'local',
    sortDate: () => 0,
  },
  sessions: {
    id: (item) => item.id,
    own: (item) => time(item.finishedAt),
    updated: () => null,
    created: (item) => time(item.finishedAt),
    order: 'newest',
    sortDate: (item) => time(item.finishedAt),
  },
  loggedResults: {
    id: (item) => item.id,
    own: (item) => time(item.createdAt),
    updated: () => null,
    created: (item) => time(item.createdAt),
    order: 'newest',
    sortDate: (item) => time(item.createdAt),
  },
  favorites: {
    id: (item) => item,
    own: () => 0,
    updated: () => null,
    created: () => 0,
    order: 'local',
    sortDate: () => 0,
  },
  profile: {
    id: () => 'profile',
    own: (item) => time(item.updatedAt),
    updated: (item) => time(item.updatedAt),
    created: () => 0,
    order: 'local',
    sortDate: () => 0,
  },
}

function touchCollection<T>(
  spec: Spec<T>,
  items: readonly T[],
  meta: Record<string, ItemMeta>,
  now: number,
  protectedIds: ReadonlySet<string> | undefined,
): Record<string, ItemMeta> {
  const next: Record<string, ItemMeta> = {}
  const present = new Set<string>()
  let changed = false

  for (const item of items) {
    const id = spec.id(item)
    const hash = hashOf(item)
    const previous = meta[id]
    present.add(id)

    if (previous && !previous.d && previous.h === hash) {
      next[id] = previous
      continue
    }

    let t: number
    if (!previous) {
      t = spec.own(item) || now
    } else {
      const updated = spec.updated(item)
      t = Math.max(updated !== null && updated > previous.t ? updated : now, previous.t + 1)
    }
    next[id] = { h: hash, t }
    changed = true
  }

  for (const [id, previous] of Object.entries(meta)) {
    if (present.has(id)) {
      continue
    }

    if (previous.d) {
      next[id] = previous
    } else {
      changed = true
      if (!protectedIds?.has(id)) {
        next[id] = { h: previous.h, t: Math.max(now, previous.t + 1), d: true }
      }
    }
  }

  return changed ? next : meta
}

/**
 * Brings the meta in line with the data: new or edited items get a new change time, items that
 * are gone become tombstones. Returns the same object when nothing changed.
 */
export function touchMeta(
  meta: SyncMeta,
  data: SyncData,
  now: number,
  protectedIds: ProtectedIds = {},
): SyncMeta {
  const next: SyncMeta = {
    routines: touchCollection(
      SPECS.routines,
      data.routines,
      meta.routines,
      now,
      protectedIds.routines,
    ),
    sessions: touchCollection(
      SPECS.sessions,
      data.sessions,
      meta.sessions,
      now,
      protectedIds.sessions,
    ),
    plans: touchCollection(SPECS.plans, data.plans, meta.plans, now, protectedIds.plans),
    loggedResults: touchCollection(
      SPECS.loggedResults,
      data.loggedResults,
      meta.loggedResults,
      now,
      protectedIds.loggedResults,
    ),
    favorites: touchCollection(
      SPECS.favorites,
      data.favorites,
      meta.favorites,
      now,
      protectedIds.favorites,
    ),
    profile: touchCollection(SPECS.profile, data.profile, meta.profile, now, protectedIds.profile),
  }

  return SYNC_COLLECTIONS.every((collection) => next[collection] === meta[collection]) ? meta : next
}

/**
 * Ids that are in the meta, missing from the data and present in the raw text of a quarantined
 * copy: the item was dropped as unreadable, not deleted.
 */
export function findProtectedIds(
  meta: SyncMeta,
  data: SyncData,
  quarantined: readonly { key: string; raw: string }[],
): ProtectedIds {
  const result: ProtectedIds = {}

  for (const collection of SYNC_COLLECTIONS) {
    // Never quarantined: an answer that cannot be read is dropped on its own.
    if (collection === 'favorites' || collection === 'profile') {
      continue
    }

    const texts = quarantined.filter((entry) => entry.key === collection).map((entry) => entry.raw)
    if (texts.length === 0) {
      continue
    }

    const known = new Set<string>(
      data[collection].map((item) => SPECS[collection].id(item as never)),
    )
    const ids = Object.entries(meta[collection])
      .filter(([id, entry]) => !entry.d && !known.has(id))
      .map(([id]) => id)
      .filter((id) => texts.some((text) => text.includes(JSON.stringify(id))))

    if (ids.length > 0) {
      result[collection] = new Set(ids)
    }
  }

  return result
}

function mergeCollection<T>(
  spec: Spec<T>,
  local: { items: readonly T[]; meta: Record<string, ItemMeta> },
  remote: { items: readonly T[]; meta: Record<string, ItemMeta> },
  keepLocal: boolean,
): { items: T[]; meta: Record<string, ItemMeta> } {
  const localItems = new Map(local.items.map((item) => [spec.id(item), item]))
  const remoteItems = new Map(remote.items.map((item) => [spec.id(item), item]))
  const meta: Record<string, ItemMeta> = {}
  const winners = new Map<string, T>()

  const entryOf = (entries: Record<string, ItemMeta>, items: Map<string, T>, id: string) => {
    const item = items.get(id)
    return entries[id] ?? (item === undefined ? undefined : { h: hashOf(item), t: 0 })
  }

  const ids = new Set([
    ...Object.keys(local.meta),
    ...Object.keys(remote.meta),
    ...localItems.keys(),
    ...remoteItems.keys(),
  ])

  for (const id of ids) {
    const l = entryOf(local.meta, localItems, id)
    const r = entryOf(remote.meta, remoteItems, id)
    let entry: ItemMeta
    let preferRemote: boolean

    if (!l || !r) {
      entry = (l ?? r) as ItemMeta
      preferRemote = !l
    } else if (l.t !== r.t) {
      preferRemote = r.t > l.t
      entry = preferRemote ? r : l
    } else if (l.h !== r.h) {
      preferRemote = r.h > l.h
      entry = preferRemote ? r : l
    } else {
      preferRemote = Boolean(l.d) && !r.d
      entry = preferRemote ? r : l
    }

    const localItem = localItems.get(id)
    if (keepLocal && preferRemote && entry.d && l && !l.d && localItem !== undefined) {
      meta[id] = { h: l.h, t: entry.t + 1 }
      winners.set(id, localItem)
      continue
    }

    if (entry.d) {
      meta[id] = entry
      continue
    }

    const item = preferRemote
      ? (remoteItems.get(id) ?? localItem)
      : (localItem ?? remoteItems.get(id))
    if (item !== undefined) {
      meta[id] = entry
      winners.set(id, item)
    }
  }

  const items: T[] = []
  if (spec.order === 'local') {
    for (const item of local.items) {
      const winner = winners.get(spec.id(item))
      if (winner !== undefined) {
        items.push(winner)
        winners.delete(spec.id(item))
      }
    }
    items.push(
      ...[...winners.values()].sort(
        (a, b) => spec.created(a) - spec.created(b) || spec.id(a).localeCompare(spec.id(b)),
      ),
    )
  } else {
    items.push(
      ...[...winners.values()].sort(
        (a, b) => spec.sortDate(b) - spec.sortDate(a) || spec.id(a).localeCompare(spec.id(b)),
      ),
    )
  }

  return { items, meta }
}

/**
 * Per id, the entry with the greater change time wins (then the greater hash, so every device
 * picks the same one). An id one side does not know is taken from the other. With `keepLocal`,
 * remote tombstones never delete a local item.
 */
export function mergeSync(
  local: SyncSnapshot,
  remote: SyncSnapshot,
  options: { keepLocal: boolean },
): SyncSnapshot {
  const { keepLocal } = options
  const merged = (collection: SyncCollection) =>
    mergeCollection(
      SPECS[collection] as Spec<unknown>,
      { items: local.data[collection], meta: local.meta[collection] },
      { items: remote.data[collection], meta: remote.meta[collection] },
      keepLocal,
    )

  const routines = merged('routines')
  const sessions = merged('sessions')
  const plans = merged('plans')
  const loggedResults = merged('loggedResults')
  const favorites = merged('favorites')
  const profile = merged('profile')

  return {
    data: {
      routines: routines.items as Routine[],
      sessions: sessions.items as WorkoutSession[],
      plans: plans.items as TrainingPlan[],
      loggedResults: loggedResults.items as LoggedResult[],
      favorites: favorites.items as string[],
      profile: profile.items as Profile[],
    },
    meta: {
      routines: routines.meta,
      sessions: sessions.meta,
      plans: plans.meta,
      loggedResults: loggedResults.meta,
      favorites: favorites.meta,
      profile: profile.meta,
    },
  }
}
