import { blockEntryLengths } from './blocks'
import { readValidated } from './persistence'
import { removeStored, writeJson } from './storage'
import { isActiveWorkout } from './validators'
import type { ActiveWorkout, Routine } from './routines'

const ACTIVE_WORKOUT_KEY = 'active-workout'

export function loadActiveWorkout(routine: Routine): ActiveWorkout | null {
  const stored = loadActiveWorkoutDraft()
  if (!stored || stored.routineId !== routine.id) {
    return null
  }

  const matchesRoutine = routine.blocks.every((block) => {
    if (block.kind === 'amrap') {
      return Array.isArray(stored.entries?.[block.id])
    }

    return Object.entries(blockEntryLengths(block)).every(([key, length]) => {
      const entries = stored.entries?.[key]
      return Array.isArray(entries) && entries.length === length
    })
  })

  return matchesRoutine ? stored : null
}

/** Raw in-progress workout, without validating it against a routine. */
export function loadActiveWorkoutDraft(): ActiveWorkout | null {
  return readValidated(ACTIVE_WORKOUT_KEY, (value) => (isActiveWorkout(value) ? value : null), null)
}

/**
 * The running workout of another routine, or null. There is one draft slot, so a
 * workout that has started must be resumed, finished or discarded before a
 * different routine may use it. Unstarted drafts can be replaced freely.
 */
export function loadConflictingWorkout(routineId: string): ActiveWorkout | null {
  const stored = loadActiveWorkoutDraft()
  return stored && stored.startedAt !== null && stored.routineId !== routineId ? stored : null
}

export function saveActiveWorkout(workout: ActiveWorkout): boolean {
  return writeJson(ACTIVE_WORKOUT_KEY, workout)
}

export function clearActiveWorkout(): void {
  removeStored(ACTIVE_WORKOUT_KEY)
}
