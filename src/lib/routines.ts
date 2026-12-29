import type { Block, Target } from './blockModel'
import { requestPersistentStorage } from './persistentStorage'
import { readUpgradedList } from './persistence'
import { removeStored, writeJson } from './storage'
import { upgradeRoutine, upgradeSession } from './upgrade/upgradeRecords'

export type Metric = 'reps' | 'time' | 'distance' | 'calories'

/** Which body side an entry covers. Unilateral work logs one entry per side. */
export type Side = 'left' | 'right'

/**
 * Where a prescribed exercise comes from. The catalog owns the definition:
 * a routine stores only the link (plus an optional rename) or free text.
 */
export type ExerciseRef =
  | {
      source: 'catalog'
      catalogId: string
      /** User rename; null shows the catalog name. */
      name: string | null
    }
  | { source: 'custom'; name: string; description: string }

/** One ramp-up set: the reps and load to do before the working sets. */
export type WarmupSet = {
  value: number
  weightKg: number | null
}

export type Routine = {
  id: string
  name: string
  description: string
  blocks: Block[]
  /**
   * The library routine this one is, or null for the user's own. The library owns its content, so
   * it is read-only and always shown as the library has it now (`followLibrary`): only the weights
   * stored here count. A copy the user makes to change it has null.
   */
  libraryRoutineId: string | null
  /**
   * Seconds to get into position after a tap that starts a clock; 0 is off. Missing or null
   * follows the setting (`routineReadySeconds`).
   */
  readySeconds?: number | null
  /** The user deleted it, but a plan still uses it: kept out of every list until none does. */
  planOnly?: true
  createdAt: string
  updatedAt: string
}

/** A routine's editable content. Library routines are created with their id. */
export type RoutineInput = Pick<Routine, 'name' | 'description' | 'blocks'> & {
  libraryRoutineId?: string | null
  readySeconds?: number | null
}

export type Actual = {
  value: number | null
  weightKg: number | null
  /** Effort of the set, 1-10, when the user rated it. */
  rpe: number | null
  /** Elapsed time for distance work, in seconds, when the app timed it. */
  durationSeconds: number | null
}

/** One completed unit of work, whatever block produced it. */
export type PerformedItem = {
  blockId: string
  exerciseName: string
  /** Catalog entry behind the exercise, when it came from the catalog. Stable across sessions. */
  catalogId: string | null
  roundIndex: number
  setIndex: number
  /** Side this item covers; null for bilateral work. */
  side: Side | null
  target: Target
  actual: Actual
  completedAt: string
  /**
   * Whether the user or a measured clock stands behind the result: false when the clock logged it
   * as planned. Missing on sessions from before this existed.
   */
  confirmed?: boolean
}

/** The plan slot a workout belongs to, frozen into the session for history. */
export type SessionPlanContext = {
  planId: string
  planName: string
  /** 1-based week of the plan. */
  weekIndex: number
  weekday: number
  /** Local date key of the slot, which survives start date changes. Missing on older sessions. */
  date?: string
}

export type WorkoutSession = {
  id: string
  routineId: string
  routineName: string
  startedAt: string
  finishedAt: string
  durationSeconds: number
  prescription: Block[]
  items: PerformedItem[]
  plan: SessionPlanContext | null
  /** Free-text note about the session, written by the user afterwards. */
  notes: string
  /** Whole seconds of each finished for-time block, one per repeat, by block id. Absent when none. */
  blockTimes?: Record<string, number[]>
}

const ROUTINES_KEY = 'routines'
const SESSIONS_KEY = 'sessions'

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/** Reference to a catalog exercise, optionally renamed by the user. */
export function catalogExerciseRef(catalogId: string, name: string | null = null): ExerciseRef {
  return { source: 'catalog', catalogId, name }
}

/** Free-text exercise with no catalog entry behind it. */
export function customExerciseRef(name = '', description = ''): ExerciseRef {
  return { source: 'custom', name, description }
}

/**
 * What is stored is brought to the current model in memory, so that everything shows even when
 * the upgrade at start could not write (`upgradeStoredData`). Only what nothing can read is set
 * aside.
 */
export function loadRoutines(): Routine[] {
  return readUpgradedList(ROUTINES_KEY, upgradeRoutine)
}

/** The routines the user sees as theirs, without those kept only for a plan. */
export function listedRoutines(routines: Routine[]): Routine[] {
  return routines.filter((routine) => !routine.planOnly)
}

export function saveRoutines(routines: Routine[]): boolean {
  return writeJson(ROUTINES_KEY, routines)
}

export function loadSessions(): WorkoutSession[] {
  return readUpgradedList(SESSIONS_KEY, upgradeSession)
}

export function saveSessions(sessions: WorkoutSession[]): boolean {
  return writeJson(SESSIONS_KEY, sessions)
}

export function clearRoutines(): void {
  removeStored(ROUTINES_KEY)
}

export function clearSessions(): void {
  removeStored(SESSIONS_KEY)
}

export function appendSession(session: WorkoutSession): boolean {
  const saved = saveSessions([session, ...loadSessions()])
  if (saved) {
    requestPersistentStorage()
  }

  return saved
}
