import {
  numberedName,
  normalizeExerciseQuery,
  type CompiledPlanSource,
  type PlanSource,
} from './planSource'
import type { Routine, RoutineInput } from './routines'
import { editBlocks, type BlockEdit } from './swapExercise'

/**
 * Edits of a preview (swaps, amounts, removals) in order, by source day: `routine:<name>` or
 * `library:<id>`.
 */
export type PlanSwaps = Record<string, BlockEdit[]>

export const NO_PLAN_SWAPS: PlanSwaps = {}

/** The swap key of a source day; null for a rest day. */
export function planSwapKey(day: PlanSource['days'][number]): string | null {
  if ('library' in day) {
    return `library:${day.library}`
  }

  return day.routine === null ? null : `routine:${day.routine}`
}

/** True when any swap is recorded. */
export function hasPlanSwaps(swaps: PlanSwaps): boolean {
  return Object.values(swaps).some((list) => list.length > 0)
}

function sameSpot(a: BlockEdit, b: BlockEdit): boolean {
  if ('sets' in a && 'sets' in b) {
    return a.blockIndex === b.blockIndex
  }

  return (
    'value' in a &&
    'value' in b &&
    a.blockIndex === b.blockIndex &&
    a.exerciseIndex === b.exerciseIndex
  )
}

/** The edit added to its day. An amount changed again in the same place replaces the last one. */
export function addPlanEdit(swaps: PlanSwaps, key: string, edit: BlockEdit): PlanSwaps {
  const list = swaps[key] ?? []
  const last = list[list.length - 1]
  const next = last && sameSpot(last, edit) ? [...list.slice(0, -1), edit] : [...list, edit]
  return { ...swaps, [key]: next }
}

/** The day without its last edit. */
export function undoPlanEdit(swaps: PlanSwaps, key: string): PlanSwaps {
  const list = (swaps[key] ?? []).slice(0, -1)
  return list.length > 0 ? { ...swaps, [key]: list } : withoutPlanSwaps(swaps, [key])
}

/** Swaps without the entries of the given keys. */
export function withoutPlanSwaps(swaps: PlanSwaps, keys: readonly string[]): PlanSwaps {
  return Object.fromEntries(Object.entries(swaps).filter(([key]) => !keys.includes(key)))
}

/** A copy of a copy counts on: "Day 2" gives "Day 3", not "Day 2 2", when there is a "Day". */
function copyNameOf(name: string, isTaken: (name: string) => boolean): string {
  const original = name.replace(/ \d+$/, '')
  return numberedName(isTaken(original) ? original : name, isTaken)
}

/**
 * The compiled plan with the swaps applied to the routines of their days. A ready-made day that
 * reuses the user's own copy leaves that copy alone: it gets a new routine under a numbered name.
 */
export function applyPlanSwaps(
  compiled: CompiledPlanSource,
  source: PlanSource,
  swaps: PlanSwaps,
  existingRoutines: readonly Routine[],
): CompiledPlanSource {
  if (!hasPlanSwaps(swaps)) {
    return compiled
  }

  const routines: RoutineInput[] = [...compiled.routines]
  const days = compiled.days.map((day) => ({ ...day }))
  const taken = new Set(
    [...existingRoutines, ...routines].map((routine) => normalizeExerciseQuery(routine.name)),
  )
  const indexOf = (name: string) =>
    routines.findIndex(
      (routine) => normalizeExerciseQuery(routine.name) === normalizeExerciseQuery(name),
    )
  const copies = new Map<string, string>()
  const applied = new Set<string>()

  for (const sourceDay of source.days) {
    const key = planSwapKey(sourceDay)
    const list = key ? swaps[key] : undefined
    const day = days.find((entry) => entry.weekday === sourceDay.weekday)
    if (!key || !list || list.length === 0 || !day?.routineName) {
      continue
    }

    const apply = (blocks: RoutineInput['blocks']) =>
      list.reduce((current, edit) => editBlocks(current, edit), blocks)

    const index = indexOf(day.routineName)
    if (index >= 0) {
      const routine = routines[index]
      // Days sharing a routine share the swap; apply it once.
      if (routine && !applied.has(key)) {
        routines[index] = { ...routine, blocks: apply(routine.blocks) }
        applied.add(key)
      }
      continue
    }

    const existing = existingRoutines.find(
      (routine) =>
        normalizeExerciseQuery(routine.name) === normalizeExerciseQuery(day.routineName ?? ''),
    )
    if (!existing) {
      continue
    }

    let copyName = copies.get(key)
    if (!copyName) {
      copyName = copyNameOf(existing.name, (value) => taken.has(normalizeExerciseQuery(value)))
      taken.add(normalizeExerciseQuery(copyName))
      copies.set(key, copyName)
      routines.push({
        name: copyName,
        description: existing.description,
        blocks: apply(existing.blocks),
        libraryId: null,
      })
    }
    day.routineName = copyName
  }

  return { ...compiled, routines, days }
}
