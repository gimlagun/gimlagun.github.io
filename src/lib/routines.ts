import { requestPersistentStorage } from './persistentStorage'
import { readValidatedList } from './persistence'
import { removeStored, writeJson } from './storage'
import { isRoutine, isWorkoutSession } from './validators'

export type Metric = 'reps' | 'time' | 'distance' | 'calories'

/** Which body side an entry covers. Unilateral work logs one entry per side. */
export type Side = 'left' | 'right'

/** What a set asks for: value is reps, seconds, meters or kcal depending on metric. */
export type Target = {
  metric: Metric
  value: number
  weightKg: number | null
}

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

export type Exercise = {
  id: string
  ref: ExerciseRef
  target: Target
  /** The target applies to each side; the workout logs one entry per side. */
  perSide: boolean
}

export type SetsBlock = {
  id: string
  kind: 'sets'
  exercise: Exercise
  /** Ramp-up sets shown before the working sets; they are never logged as entries. */
  warmup: WarmupSet[]
  sets: number
  restSeconds: number
  /** Caps each set at this many seconds; the set timer completes it when it ends. */
  setDurationSeconds: number | null
}

/** One ramp-up set: the reps and load to do before the working sets. */
export type WarmupSet = {
  value: number
  weightKg: number | null
}

export type CircuitBlock = {
  id: string
  kind: 'circuit'
  exercises: Exercise[]
  rounds: number
  restBetweenExercisesSeconds: number
  restBetweenRoundsSeconds: number
  roundDurationSeconds: number | null
}

export type IntervalWork = {
  metric: 'time' | 'distance'
  value: number
}

export type IntervalBlock = {
  id: string
  kind: 'interval'
  name: string
  /** Catalog exercise the name stands for, so the workout can show how it is done. */
  catalogId?: string
  rounds: number
  work: IntervalWork
  restSeconds: number
}

export type AmrapBlock = {
  id: string
  kind: 'amrap'
  exercises: Exercise[]
  durationSeconds: number
}

export type EmomBlock = {
  id: string
  kind: 'emom'
  exercises: Exercise[]
  rounds: number
  everySeconds: number
}

export type LadderBlock = {
  id: string
  kind: 'ladder'
  exercises: Exercise[]
  scheme: number[]
}

export type ForTimeBlock = {
  id: string
  kind: 'forTime'
  exercises: Exercise[]
  rounds: number
  timeCapSeconds: number | null
}

export type RoutineBlock =
  SetsBlock | CircuitBlock | IntervalBlock | AmrapBlock | EmomBlock | LadderBlock | ForTimeBlock

export type Routine = {
  id: string
  name: string
  description: string
  blocks: RoutineBlock[]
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

/** Live, editable state for one set while a workout is in progress. */
export type SetEntry = {
  value: number | null
  weightKg: number | null
  done: boolean
  completedAt: number | null
  /** Side this entry covers; null for bilateral work or a round that covers both sides. */
  side: Side | null
  /** Effort of the set, 1-10, when the user rated it. */
  rpe: number | null
  /** Elapsed time for distance work, in seconds, when the app timed it. */
  durationSeconds: number | null
  /**
   * Whether the user or a measured clock stands behind the result: false when the clock logged
   * it as planned. Missing on entries from before this existed.
   */
  confirmed?: boolean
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
  /** As `SetEntry.confirmed`. Missing on sessions from before this existed. */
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
  prescription: RoutineBlock[]
  items: PerformedItem[]
  plan: SessionPlanContext | null
  /** Free-text note about the session, written by the user afterwards. */
  notes: string
  /** Whole seconds each finished ladder or for-time block took, by block id. Absent when none. */
  blockTimes?: Record<string, number>
}

/** Interval items carry no catalog id of their own: their block in the prescription does. */
export function performedCatalogId(
  item: PerformedItem,
  session: WorkoutSession,
): string | undefined {
  if (item.catalogId) {
    return item.catalogId
  }
  const block = session.prescription.find((candidate) => candidate.id === item.blockId)
  return block?.kind === 'interval' ? block.catalogId : undefined
}

/** Weight picked per exercise id for this session, applied over the routine target. */
export type SessionLoads = Record<string, number | null>

export type ActivitySpec =
  | { kind: 'rest'; seconds: number }
  // Countdown into work. `asked`: the user pressed Start; otherwise one block follows another.
  // `then` is the work it leads to when that is not simply the next round: `elapsed` is the
  // seconds that work had already run, so it goes on from there.
  | {
      kind: 'ready'
      seconds: number
      asked: boolean
      then?: { spec: ActivitySpec; elapsed: number }
    }
  | { kind: 'hold'; key: string; index: number; seconds: number }
  // `cued` counts the phase cues already given, so each is announced once.
  | { kind: 'round'; blockId: string; roundIndex: number; seconds: number; cued?: number }
  // AMRAP and EMOM have a length; distance intervals, ladder and for time count up (null).
  // `capCued` marks the for-time cap as announced. `reported` counts the EMOM rounds already
  // called, so the clock drives them and never goes back to one that was unticked.
  | {
      kind: 'block'
      blockId: string
      seconds: number | null
      capCued?: boolean
      reported?: number
    }

/** The one thing happening now: a rest, a countdown, a hold, a round or a block's own clock. */
export type Activity = { startedAt: number } & ActivitySpec

/**
 * The workout in progress. Times are epoch milliseconds, durations seconds. Time left, the
 * EMOM round and the circuit station are derived from it, never stored.
 */
export type ActiveWorkout = {
  /** Copy taken when the workout starts; from then on only the copy counts. */
  routine: Routine
  /** Block ids in session order. */
  blockOrder: string[]
  /** Null until the workout starts, so setting up loads never counts as workout time. */
  startedAt: number | null
  pausedAt: number | null
  /** Total of the pauses already over. */
  pausedMs: number
  activity: Activity | null
  /** The current block was started, so its next round needs no tap. */
  autoContinue: boolean
  /** Seconds run by block clocks that are not running; an ended AMRAP holds its duration. */
  blockElapsed: Record<string, number>
  /** Sets the clock logged while nobody was looking, until the next action by the user. */
  loggedAway: { blockId: string; sets: { key: string; index: number }[] } | null
  entries: Record<string, SetEntry[]>
  /** Loads adjusted for this session, so they survive a reload. */
  loads: SessionLoads
  /** Kept with the workout so resuming a plan workout never loses the slot. */
  plan: SessionPlanContext | null
  /** Seconds to get into position before work on a clock; resolved when the workout is opened. */
  readySeconds?: number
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

export function createExercise(overrides: Partial<Exercise> = {}): Exercise {
  return {
    id: createId(),
    ref: customExerciseRef(),
    target: { metric: 'reps', value: 10, weightKg: null },
    perSide: false,
    ...overrides,
  }
}

export function loadRoutines(): Routine[] {
  return readValidatedList(ROUTINES_KEY, isRoutine)
}

/** The routines the user sees as theirs, without those kept only for a plan. */
export function listedRoutines(routines: Routine[]): Routine[] {
  return routines.filter((routine) => !routine.planOnly)
}

export function saveRoutines(routines: Routine[]): boolean {
  return writeJson(ROUTINES_KEY, routines)
}

export function loadSessions(): WorkoutSession[] {
  return readValidatedList(SESSIONS_KEY, isWorkoutSession)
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
