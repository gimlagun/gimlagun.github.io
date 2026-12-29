import { isRecord } from '../validators'
import { hashOf, type ItemMeta, type SyncMeta } from '../syncMerge'

/**
 * Sync notices an edit by the content hash of an item. Converting an item changes its hash
 * without anybody editing it, so the meta takes the new hash and keeps the change time: every
 * device that converts the same item ends with the same entry, and none looks newer than another.
 */

export type UpgradedItem = {
  id: string
  /** The value as it was stored. */
  before: unknown
  /** What it became. */
  after: unknown
}

export type UpgradedItems = Partial<Record<'routines' | 'sessions', readonly UpgradedItem[]>>

function upgradeEntries(
  entries: Record<string, ItemMeta>,
  items: readonly UpgradedItem[] | undefined,
): Record<string, ItemMeta> {
  let next: Record<string, ItemMeta> | null = null

  for (const { id, before, after } of items ?? []) {
    const entry = entries[id]
    // A tombstone stays. A hash that is not the old content's means an edit nobody has recorded
    // yet: left as it is, the next sync sees it as the edit it is.
    if (!entry || entry.d || entry.h !== hashOf(before)) {
      continue
    }

    const h = hashOf(after)
    if (h !== entry.h) {
      next ??= { ...entries }
      next[id] = { ...entry, h }
    }
  }

  return next ?? entries
}

/** The meta with the hash of every converted routine and session brought up to date. */
export function upgradeMeta(meta: SyncMeta, items: UpgradedItems): SyncMeta {
  const routines = upgradeEntries(meta.routines, items.routines)
  const sessions = upgradeEntries(meta.sessions, items.sessions)

  return routines === meta.routines && sessions === meta.sessions
    ? meta
    : { ...meta, routines, sessions }
}

/** The records of a list that were converted, with the value they had. */
export function convertedItems(
  before: readonly unknown[],
  after: readonly unknown[],
): UpgradedItem[] {
  const items: UpgradedItem[] = []
  after.forEach((value, index) => {
    const old = before[index]
    if (value !== old && isRecord(old) && typeof old.id === 'string') {
      items.push({ id: old.id, before: old, after: value })
    }
  })

  return items
}
