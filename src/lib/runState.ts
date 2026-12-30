import type { Block } from './blockModel'
import type { Side } from './routines'

/**
 * The workout in progress over the timeline (`docs/workout-model.md`, "Running a workout").
 * Times are epoch milliseconds, durations seconds.
 */

/** One set while the workout is in progress. */
export type RunEntry = {
  value: number | null
  weightKg: number | null
  done: boolean
  completedAt: number | null
  side: Side | null
  rpe: number | null
  /** Seconds a stopwatch ran, for distance work. */
  durationSeconds: number | null
  /** The user said so, or the clock measured it with the workout in view. */
  confirmed: boolean
}

/** Where the workout is. Everything else on the screen is derived from it and the timeline. */
export type Position = {
  segmentId: string
  /** When the segment began, moved forward by pauses. Null: it waits for the user. */
  startedAt: number | null
  /** Its length now, which the user may change in a rest; null when the user ends it. */
  seconds: number | null
  /**
   * A countdown before the segment runs, or goes on: after skipping a rest, a pause or Restart.
   * While it lasts the segment's own clock stands at `elapsed`, and `startedAt` is null.
   */
  lead: { startedAt: number; seconds: number; elapsed: number } | null
  /** The user finished the work of an `every` window: what is left is rest. */
  workDone: boolean
  /** The time cap has been announced. */
  capCued: boolean
}

/** The weight of each target of an exercise for this session, in the order of its targets. */
export type RunLoads = Record<string, (number | null)[]>

export type RunRoutine = {
  id: string
  name: string
  description: string
  libraryRoutineId: string | null
  blocks: Block[]
  /** When the routine was last saved: a draft is stale once the saved routine moves on. */
  updatedAt: string
}

export type Run = {
  /** Copy taken when the workout opens; from Start on only the copy counts. */
  routine: RunRoutine
  /** Block ids in session order. */
  blockOrder: string[]
  /** Resolved when it opens: the routine's, or the setting. */
  readySeconds: number
  /** Null until the workout starts, so setting up loads never counts as workout time. */
  startedAt: number | null
  pausedAt: number | null
  /** Total of the pauses already over. */
  pausedMs: number
  /** Null once nothing is left to do. */
  position: Position | null
  /** By exercise id, in the order of `entryPosition`. */
  entries: Record<string, RunEntry[]>
  /** Rounds done per AMRAP work segment. A segment is here from the moment it ended, or got a round. */
  amrapRounds: Record<string, number>
  /** AMRAP work segments that are over. */
  amrapsOver: string[]
  /** Seconds a stopped stopwatch or block clock had run, by segment id. */
  banked: Record<string, number>
  /** Sets the clock logged while nobody was looking, until the next action by the user. */
  loggedAway: { blockId: string; sets: { exerciseId: string; index: number }[] } | null
  loads: RunLoads
  /** Set by "Shorter today": the day it was asked for, and the whole workout to go back to. */
  shortened?: { day: string; blocks: Block[]; loads: RunLoads }
}

/** Something that happened at `at`, the time it was due and not the time of the tick. */
export type RunEvent = { at: number } & (
  | { type: 'segment-over'; segmentId: string }
  | { type: 'lead-over'; segmentId: string }
  | { type: 'cap'; segmentId: string }
)

export type RunResult = { run: Run; events: RunEvent[] }
