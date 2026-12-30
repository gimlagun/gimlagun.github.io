import { targetForRound } from './blockHelpers'
import { localDateKey } from './dateKey'
import { blocksChanged } from './libraryVersion'
import { readValidated } from './persistence'
import { routineReadySeconds } from './readySeconds'
import type { Routine } from './routines'
import { createRun } from './runClock'
import type { Run, RunRoutine } from './runState'
import { compiledRun } from './runTimeline'
import { wholeBlocks, wholeToday } from './shorterToday'
import { readRaw, removeStored, writeJson } from './storage'
import { isActiveWorkout } from './validators'

const ACTIVE_WORKOUT_KEY = 'active-workout'

type Snapshot = { raw: string | null; value: Run | null }

/** What the last read of storage found, so an unchanged value keeps its identity. */
let snapshot: Snapshot | null = null
/** A write storage refused: the workout still lives here until storage changes under it. */
let unsaved: { value: Run | null; rawBefore: string | null } | null = null
const listeners = new Set<() => void>()

/**
 * A stored workout is read as one only when its entries fit its own routine copy (`isActiveWorkout`)
 * and its position is a segment of what that routine compiles to. Anything else cannot be resumed.
 */
function decode(value: unknown): Run | null {
  if (!isActiveWorkout(value)) {
    return null
  }

  return value.position === null || compiledRun(value).indexOf.has(value.position.segmentId)
    ? value
    : null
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
export function getActiveWorkout(): Run | null {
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
export function setActiveWorkout(workout: Run): boolean {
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
export function getConflictingWorkout(routineId: string): Run | null {
  const stored = getActiveWorkout()
  return stored && stored.startedAt !== null && stored.routine.id !== routineId ? stored : null
}

/** The part of a routine a workout keeps: its own copy, taken when the workout opens. */
export function toRunRoutine(routine: Routine): RunRoutine {
  const { id, name, description, libraryRoutineId, blocks, updatedAt } = routine
  // Routines stored before the library existed lack its field, which a stored workout must have.
  const library: string | null | undefined = libraryRoutineId
  return { id, name, description, libraryRoutineId: library ?? null, blocks, updatedAt }
}

/**
 * Loads picked in a draft, target by target, except where the edited routine now asks for another
 * weight: that target follows the routine.
 */
function keptLoads(draft: Run, saved: Routine): Run['loads'] {
  const exercises = (blocks: Routine['blocks']) =>
    new Map(blocks.flatMap((block) => block.exercises).map((exercise) => [exercise.id, exercise]))
  const before = exercises(draft.routine.blocks)
  const after = exercises(saved.blocks)

  const kept: Run['loads'] = {}
  for (const [id, picked] of Object.entries(draft.loads)) {
    const was = before.get(id)
    const now = after.get(id)
    if (!was || !now) {
      continue
    }

    const weights = picked.map((weight, round) => {
      const asked = targetForRound(now, round).weightKg
      return targetForRound(was, round).weightKg === asked ? weight : asked
    })
    // What the routine asks for anyway is no pick at all.
    if (weights.some((weight, round) => weight !== targetForRound(now, round).weightKg)) {
      kept[id] = weights
    }
  }

  return kept
}

/** The stored workout. A draft made shorter on another day is whole again: it was for that day. */
function todaysWorkout(): Run | null {
  const stored = getActiveWorkout()
  const now = new Date()
  return stored?.shortened &&
    stored.startedAt === null &&
    stored.shortened.day !== localDateKey(now)
    ? wholeToday(stored, now.getTime())
    : stored
}

/**
 * The workout to show when `/workout/:routineId` opens, stored as the current one. Before Start
 * the draft follows the saved routine; from Start on only its own
 * copy counts, so editing or deleting the routine leaves the workout alone. Null when there is
 * nothing to run: no workout and no saved routine. `startLoads` are the weights a new draft
 * opens with (`startingLoads`).
 */
export function openWorkout(
  routineId: string,
  saved: Routine | undefined,
  startLoads: Run['loads'] = {},
): Run | null {
  const stored = todaysWorkout()

  if (stored?.routine.id === routineId && stored.startedAt !== null) {
    return stored
  }

  if (!saved) {
    return null
  }

  const readySeconds = routineReadySeconds(saved)
  if (
    stored?.routine.id === routineId &&
    stored.routine.updatedAt === saved.updatedAt &&
    // The library may have changed its routine since, which is not an update by the user.
    !blocksChanged(wholeBlocks(stored), saved.blocks)
  ) {
    // The setting may have changed since the draft was made: only Start fixes it.
    if (stored.readySeconds === readySeconds) {
      if (stored !== getActiveWorkout()) {
        setActiveWorkout(stored)
      }
      return stored
    }

    const changed = { ...stored, readySeconds }
    // The countdown is part of the timeline: when the position is not in it any more, start over.
    const refreshed = decode(changed)
      ? changed
      : {
          ...createRun(stored.routine, { readySeconds, loads: stored.loads }),
          ...(stored.shortened ? { shortened: stored.shortened } : {}),
        }
    setActiveWorkout(refreshed)
    return refreshed
  }

  const draft = createRun(toRunRoutine(saved), {
    readySeconds,
    loads: {
      ...startLoads,
      ...(stored?.routine.id === routineId ? keptLoads(wholeToday(stored, Date.now()), saved) : {}),
    },
  })
  setActiveWorkout(draft)
  return draft
}
