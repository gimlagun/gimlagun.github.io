import { blockEntryLengths, blockExercises } from './blocks'
import { readValidated } from './persistence'
import { readRaw, removeStored, writeJson } from './storage'
import { isActiveWorkout } from './validators'
import { blocksChanged } from './libraryVersion'
import type { ActiveWorkout, Routine, SessionLoads, SessionPlanContext } from './routines'
import { routineReadySeconds } from './readySeconds'
import { createActiveWorkout } from './workoutClock'

const ACTIVE_WORKOUT_KEY = 'active-workout'

type Snapshot = { raw: string | null; value: ActiveWorkout | null }

/** What the last read of storage found, so an unchanged value keeps its identity. */
let snapshot: Snapshot | null = null
/** A write storage refused: the workout still lives here until storage changes under it. */
let unsaved: { value: ActiveWorkout | null; rawBefore: string | null } | null = null
const listeners = new Set<() => void>()

/** A stored workout whose entries do not fit its own routine copy cannot be resumed. */
function entriesFit(workout: ActiveWorkout): boolean {
  return workout.routine.blocks.every((block) => {
    if (block.kind === 'amrap') {
      return Array.isArray(workout.entries[block.id])
    }

    return Object.entries(blockEntryLengths(block)).every(([key, length]) => {
      const entries = workout.entries[key]
      return Array.isArray(entries) && entries.length === length
    })
  })
}

function decode(value: unknown): ActiveWorkout | null {
  return isActiveWorkout(value) && entriesFit(value) ? value : null
}

function notify() {
  for (const listener of listeners) {
    listener()
  }
}

/**
 * The workout in progress, or null. The same object comes back until storage changes, so it can
 * be read with `useSyncExternalStore`.
 */
export function getActiveWorkout(): ActiveWorkout | null {
  const raw = readRaw(ACTIVE_WORKOUT_KEY)

  if (unsaved) {
    if (raw === unsaved.rawBefore) {
      return unsaved.value
    }
    unsaved = null
  }

  if (snapshot?.raw === raw) {
    return snapshot.value
  }

  const value = raw === null ? null : readValidated(ACTIVE_WORKOUT_KEY, decode, null)
  snapshot = { raw, value }
  return value
}

/** Stores the workout and tells every screen. False when the browser refused to keep it. */
export function setActiveWorkout(workout: ActiveWorkout): boolean {
  const rawBefore = readRaw(ACTIVE_WORKOUT_KEY)
  const stored = writeJson(ACTIVE_WORKOUT_KEY, workout)
  unsaved = stored ? null : { value: workout, rawBefore }
  if (stored) {
    snapshot = { raw: readRaw(ACTIVE_WORKOUT_KEY), value: workout }
  }
  notify()
  return stored
}

export function clearActiveWorkout(): void {
  unsaved = null
  removeStored(ACTIVE_WORKOUT_KEY)
  snapshot = { raw: null, value: null }
  notify()
}

export function subscribeActiveWorkout(listener: () => void): () => void {
  listeners.add(listener)
  // Another tab, a restored backup or a test may change storage without telling this module.
  const onStorage = () => notify()
  window.addEventListener('storage', onStorage)

  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

/**
 * The running workout of another routine, or null. There is one slot, so a workout that has
 * started must be resumed, finished or discarded before a different routine may use it.
 * Unstarted drafts can be replaced freely.
 */
export function getConflictingWorkout(routineId: string): ActiveWorkout | null {
  const stored = getActiveWorkout()
  return stored && stored.startedAt !== null && stored.routine.id !== routineId ? stored : null
}

/** Loads picked in a draft, except where the edited routine now asks for another weight. */
function keptLoads(draft: ActiveWorkout, saved: Routine): SessionLoads {
  const weights = (routine: Routine) =>
    new Map(
      routine.blocks
        .flatMap(blockExercises)
        .map((exercise) => [exercise.id, exercise.target.weightKg]),
    )
  const before = weights(draft.routine)
  const after = weights(saved)

  return Object.fromEntries(
    Object.entries(draft.loads).filter(([id]) => before.get(id) === after.get(id)),
  )
}

/**
 * The workout to show when `/workout/:routineId` opens, stored as the current one. Before Start
 * the draft follows the saved routine and the plan day in the link; from Start on only its own
 * copy counts, so editing or deleting the routine leaves the workout alone. Null when there is
 * nothing to run: no workout and no saved routine. `startLoads` are the weights a new draft
 * opens with (`startingLoads`).
 */
export function openWorkout(
  routineId: string,
  saved: Routine | undefined,
  plan: SessionPlanContext | null,
  startLoads: SessionLoads = {},
): ActiveWorkout | null {
  const stored = getActiveWorkout()

  if (stored?.routine.id === routineId && stored.startedAt !== null) {
    return stored
  }

  if (!saved) {
    return null
  }

  if (
    stored?.routine.id === routineId &&
    stored.routine.updatedAt === saved.updatedAt &&
    // The library may have changed its routine since, which is not an update by the user.
    !blocksChanged(stored.routine.blocks, saved.blocks) &&
    JSON.stringify(stored.plan) === JSON.stringify(plan)
  ) {
    // The setting may have changed since the draft was made: only Start fixes it.
    const readySeconds = routineReadySeconds(saved)
    if (stored.readySeconds === readySeconds) {
      return stored
    }

    const refreshed = { ...stored, readySeconds }
    setActiveWorkout(refreshed)
    return refreshed
  }

  const draft: ActiveWorkout = {
    ...createActiveWorkout(saved, {
      plan,
      loads: {
        ...startLoads,
        ...(stored?.routine.id === routineId ? keptLoads(stored, saved) : {}),
      },
    }),
    readySeconds: routineReadySeconds(saved),
  }
  setActiveWorkout(draft)
  return draft
}
