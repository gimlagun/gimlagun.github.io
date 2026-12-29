import type { Block, Target } from './blockModel'
import type { Actual, SessionPlanContext, Side } from './routines'

/**
 * What is stored about routines and finished workouts with the new block model
 * (`docs/workout-model-v2.md`). They will replace `Routine` and `WorkoutSession` of `routines.ts`.
 */

export type StoredRoutine = {
  id: string
  name: string
  description: string
  blocks: Block[]
  /** The library routine this one is, or null for the user's own. */
  libraryRoutineId: string | null
  /** Seconds to get into position; 0 is off. Missing or null follows the setting. */
  readySeconds?: number | null
  /** The user deleted it, but a plan still uses it. */
  planOnly?: true
  createdAt: string
  updatedAt: string
}

/** One completed unit of work. */
export type StoredItem = {
  blockId: string
  exerciseName: string
  /** Catalog entry behind the exercise, when it came from the catalog. */
  catalogId: string | null
  roundIndex: number
  setIndex: number
  side: Side | null
  target: Target
  actual: Actual
  completedAt: string
  /** Missing on sessions from before this existed. */
  confirmed?: boolean
}

export type StoredSession = {
  id: string
  routineId: string
  routineName: string
  startedAt: string
  finishedAt: string
  durationSeconds: number
  prescription: Block[]
  items: StoredItem[]
  plan: SessionPlanContext | null
  notes: string
  /** Whole seconds of each finished for-time block, one per repeat, by block id. Absent when none. */
  blockTimes?: Record<string, number[]>
}
