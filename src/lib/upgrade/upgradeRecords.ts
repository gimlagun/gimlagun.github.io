import type { Block, Target } from '../blockModel'
import { createTarget } from '../blockHelpers'
import { isBlock } from '../blockValidation'
import { convertBlock } from '../convertBlocks'
import type { StoredItem, StoredRoutine, StoredSession } from '../storedModel'
import { isRecord } from '../validators'
import {
  hasOldRoutineFields,
  hasOldSessionFields,
  isOldBlock,
  isOldBlockTimes,
  isOldItem,
} from './oldModel'
import { isStoredItem, isStoredRoutine, isStoredSession } from './storedValidation'

/**
 * Stored routines and sessions from the old block model, brought to the new one
 * (`docs/workout-model-v2.md`, Existing data). Pure and deterministic: the same record gives the
 * same JSON text on every device, because sync notices changes by content. A record already in
 * the new model comes back as the same object.
 */

/** A block of either model, in a list that may hold both. */
function upgradeBlock(value: unknown): Block | null {
  if (isBlock(value)) {
    return value
  }

  return isOldBlock(value) ? convertBlock(value) : null
}

function upgradeBlocks(values: unknown[]): Block[] | null {
  const blocks: Block[] = []
  for (const value of values) {
    const block = upgradeBlock(value)
    if (!block) {
      return null
    }
    blocks.push(block)
  }

  return blocks
}

export function upgradeRoutine(value: unknown): StoredRoutine | null {
  if (isStoredRoutine(value)) {
    return value
  }
  if (!isRecord(value) || !hasOldRoutineFields(value)) {
    return null
  }

  const blocks = upgradeBlocks(value.blocks as unknown[])
  if (!blocks) {
    return null
  }

  // `blocks` exists already, so the other keys keep their place.
  const upgraded = { ...value, blocks }
  return isStoredRoutine(upgraded) ? upgraded : null
}

const notNegative = (value: number): number => Math.max(0, value)

/** The target of an old item, as `convertBlocks` converts the target of an exercise. */
function upgradeTarget(old: Record<string, unknown>): Target {
  return createTarget({
    metric: old.metric as Target['metric'],
    value: notNegative(old.value as number),
    weightKg: old.weightKg === null ? null : notNegative(old.weightKg as number),
  })
}

function upgradeItem(value: unknown, intervalCatalogIds: Map<string, string>): StoredItem | null {
  // A target with an effort is already the new one: the old check would also take it.
  const stored = isStoredItem(value)
  if (!stored && !isOldItem(value)) {
    return null
  }

  const item = value as Record<string, unknown> & { blockId: string; catalogId: string | null }
  const target = stored
    ? item.target
    : upgradeTarget(item.target as unknown as Record<string, unknown>)
  const catalogId = item.catalogId ?? intervalCatalogIds.get(item.blockId) ?? null
  return { ...item, catalogId, target } as unknown as StoredItem
}

function upgradeBlockTimes(times: Record<string, unknown>): Record<string, number[]> {
  return Object.fromEntries(
    Object.entries(times).map(([id, seconds]) => [
      id,
      typeof seconds === 'number' ? [seconds] : (seconds as number[]),
    ]),
  )
}

export function upgradeSession(value: unknown): StoredSession | null {
  if (isStoredSession(value)) {
    return value
  }
  if (!isRecord(value) || !hasOldSessionFields(value)) {
    return null
  }

  const prescription = upgradeBlocks(value.prescription as unknown[])
  if (!prescription) {
    return null
  }

  // Interval items carried no catalog id: their block had it.
  const intervalCatalogIds = new Map<string, string>()
  for (const block of value.prescription as unknown[]) {
    if (isOldBlock(block) && block.kind === 'interval' && block.catalogId) {
      intervalCatalogIds.set(block.id, block.catalogId)
    }
  }

  const items: StoredItem[] = []
  for (const entry of value.items as unknown[]) {
    const item = upgradeItem(entry, intervalCatalogIds)
    if (!item) {
      return null
    }
    items.push(item)
  }

  const times = value.blockTimes
  const upgraded = {
    ...value,
    prescription,
    items,
    ...(times !== undefined && (isOldBlockTimes(times) || isRecord(times))
      ? { blockTimes: upgradeBlockTimes(times as Record<string, unknown>) }
      : {}),
  }
  return isStoredSession(upgraded) ? upgraded : null
}

export type UpgradedList<T> = {
  /** The readable values, upgraded. */
  items: T[]
  /** The whole list as it was, in its order, with each readable value upgraded. */
  merged: unknown[]
  /** Whether any value is not the one that was given. */
  changed: boolean
  /** The values nothing could read, as they were. */
  unreadable: unknown[]
}

export function upgradeList<T>(
  values: unknown[],
  upgrade: (value: unknown) => T | null,
): UpgradedList<T> {
  const items: T[] = []
  const unreadable: unknown[] = []
  let changed = false

  const merged = values.map((value) => {
    let upgraded: T | null = null
    try {
      upgraded = upgrade(value)
    } catch {
      upgraded = null
    }

    if (upgraded === null) {
      unreadable.push(value)
      return value
    }

    items.push(upgraded)
    changed ||= (upgraded as unknown) !== value
    return upgraded
  })

  return { items, merged, changed, unreadable }
}
