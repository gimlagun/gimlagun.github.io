import { catalogExercise } from '../exerciseRef'
import { isMetric } from '../metrics'
import type { Actual, ExerciseRef, Metric, SessionPlanContext, Side } from '../routines'
import {
  isExerciseRef,
  isReadySeconds,
  isRecord,
  isSessionPlanContext,
  isTimestamp,
} from '../validators'

/**
 * A frozen copy of the block model that stored data had (`docs/workout-model.md`, "Existing data"): the
 * types, the checks that read stored values as tolerantly as the app did, and the few helpers the
 * conversion needs. It stays as long as old data can be found (storage, backups, files in the
 * cloud, links). Nothing here changes: a fix belongs in the conversion.
 */

export type Target = {
  metric: Metric
  value: number
  weightKg: number | null
}

export type Exercise = {
  id: string
  ref: ExerciseRef
  target: Target
  /** The target applies to each side; the workout logs one entry per side. */
  perSide: boolean
}

/** One ramp-up set: the reps and load to do before the working sets. */
export type WarmupSet = {
  value: number
  weightKg: number | null
}

export type SetsBlock = {
  id: string
  kind: 'sets'
  exercise: Exercise
  warmup: WarmupSet[]
  sets: number
  restSeconds: number
  setDurationSeconds: number | null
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
  /** Catalog exercise the name stands for. */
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

export type BlockKind = RoutineBlock['kind']

export type Routine = {
  id: string
  name: string
  description: string
  blocks: RoutineBlock[]
  libraryRoutineId: string | null
  readySeconds?: number | null
  planOnly?: true
  createdAt: string
  updatedAt: string
}

export type SetEntry = {
  value: number | null
  weightKg: number | null
  done: boolean
  completedAt: number | null
  side: Side | null
  rpe: number | null
  durationSeconds: number | null
  confirmed?: boolean
}

export type PerformedItem = {
  blockId: string
  exerciseName: string
  catalogId: string | null
  roundIndex: number
  setIndex: number
  side: Side | null
  target: Target
  actual: Actual
  completedAt: string
  confirmed?: boolean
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
  notes: string
  /** Whole seconds each finished ladder or for-time block took, by block id. Absent when none. */
  blockTimes?: Record<string, number>
}

export type SessionLoads = Record<string, number | null>

export type ActivitySpec =
  | { kind: 'rest'; seconds: number }
  | {
      kind: 'ready'
      seconds: number
      asked: boolean
      then?: { spec: ActivitySpec; elapsed: number }
    }
  | { kind: 'hold'; key: string; index: number; seconds: number }
  | { kind: 'round'; blockId: string; roundIndex: number; seconds: number; cued?: number }
  | {
      kind: 'block'
      blockId: string
      seconds: number | null
      capCued?: boolean
      reported?: number
    }

export type Activity = { startedAt: number } & ActivitySpec

/** The workout in progress. Times are epoch milliseconds, durations seconds. */
export type ActiveWorkout = {
  routine: Routine
  blockOrder: string[]
  startedAt: number | null
  pausedAt: number | null
  pausedMs: number
  activity: Activity | null
  autoContinue: boolean
  blockElapsed: Record<string, number>
  loggedAway: { blockId: string; sets: { key: string; index: number }[] } | null
  entries: Record<string, SetEntry[]>
  loads: SessionLoads
  plan: SessionPlanContext | null
  readySeconds?: number
}

// --- Checks ---------------------------------------------------------------------------------

function isTarget(value: unknown): boolean {
  if (!isRecord(value)) {
    return false
  }

  return (
    isMetric(value.metric) &&
    typeof value.value === 'number' &&
    (value.weightKg === null || typeof value.weightKg === 'number')
  )
}

function isWarmupSet(value: unknown): boolean {
  if (!isRecord(value)) {
    return false
  }

  return (
    typeof value.value === 'number' &&
    (value.weightKg === null || typeof value.weightKg === 'number')
  )
}

function isExercise(value: unknown): boolean {
  if (!isRecord(value)) {
    return false
  }

  return (
    typeof value.id === 'string' &&
    isExerciseRef(value.ref) &&
    typeof value.perSide === 'boolean' &&
    isTarget(value.target)
  )
}

function hasExercises(value: Record<string, unknown>): boolean {
  return (
    Array.isArray(value.exercises) &&
    value.exercises.length > 0 &&
    value.exercises.every(isExercise)
  )
}

type BlockValidator = (value: Record<string, unknown>) => boolean

const blockValidators: Record<BlockKind, BlockValidator> = {
  sets: (value) =>
    typeof value.sets === 'number' &&
    typeof value.restSeconds === 'number' &&
    (value.setDurationSeconds === null || typeof value.setDurationSeconds === 'number') &&
    Array.isArray(value.warmup) &&
    value.warmup.every(isWarmupSet) &&
    isExercise(value.exercise),
  circuit: (value) =>
    hasExercises(value) &&
    typeof value.rounds === 'number' &&
    typeof value.restBetweenExercisesSeconds === 'number' &&
    typeof value.restBetweenRoundsSeconds === 'number' &&
    (value.roundDurationSeconds === null || typeof value.roundDurationSeconds === 'number'),
  interval: (value) =>
    typeof value.name === 'string' &&
    (value.catalogId === undefined || typeof value.catalogId === 'string') &&
    typeof value.rounds === 'number' &&
    isRecord(value.work) &&
    (value.work.metric === 'time' || value.work.metric === 'distance') &&
    typeof value.work.value === 'number' &&
    typeof value.restSeconds === 'number',
  emom: (value) =>
    hasExercises(value) &&
    typeof value.rounds === 'number' &&
    typeof value.everySeconds === 'number',
  amrap: (value) => hasExercises(value) && typeof value.durationSeconds === 'number',
  ladder: (value) =>
    hasExercises(value) &&
    Array.isArray(value.scheme) &&
    value.scheme.length > 0 &&
    value.scheme.every((entry) => typeof entry === 'number'),
  forTime: (value) =>
    hasExercises(value) &&
    typeof value.rounds === 'number' &&
    (value.timeCapSeconds === null || typeof value.timeCapSeconds === 'number'),
}

function isBlockKind(value: unknown): value is BlockKind {
  return typeof value === 'string' && Object.hasOwn(blockValidators, value)
}

export function isOldBlock(value: unknown): value is RoutineBlock {
  if (!isRecord(value) || typeof value.id !== 'string' || !isBlockKind(value.kind)) {
    return false
  }

  return blockValidators[value.kind](value)
}

/** The fields of a routine other than its blocks, held to the rules the app had. */
export function hasOldRoutineFields(value: Record<string, unknown>): boolean {
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.description === 'string' &&
    Array.isArray(value.blocks) &&
    (value.libraryRoutineId === undefined ||
      value.libraryRoutineId === null ||
      typeof value.libraryRoutineId === 'string') &&
    (value.planOnly === undefined || value.planOnly === true) &&
    (value.readySeconds === undefined ||
      value.readySeconds === null ||
      isReadySeconds(value.readySeconds)) &&
    isTimestamp(value.createdAt) &&
    isTimestamp(value.updatedAt)
  )
}

export function isOldRoutine(value: unknown): value is Routine {
  return (
    isRecord(value) && hasOldRoutineFields(value) && (value.blocks as unknown[]).every(isOldBlock)
  )
}

export function isOldItem(value: unknown): value is PerformedItem {
  if (!isRecord(value) || !isRecord(value.actual)) {
    return false
  }

  return hasItemFields(value) && isTarget(value.target)
}

/** What an item has apart from its target, which differs between the models. */
export function hasItemFields(value: Record<string, unknown>): boolean {
  const actual = value.actual
  return (
    isRecord(actual) &&
    typeof value.blockId === 'string' &&
    typeof value.exerciseName === 'string' &&
    (value.catalogId === null || typeof value.catalogId === 'string') &&
    typeof value.roundIndex === 'number' &&
    typeof value.setIndex === 'number' &&
    (value.side === null || value.side === 'left' || value.side === 'right') &&
    (actual.value === null || typeof actual.value === 'number') &&
    (actual.weightKg === null || typeof actual.weightKg === 'number') &&
    (actual.rpe === null || typeof actual.rpe === 'number') &&
    (actual.durationSeconds === null || typeof actual.durationSeconds === 'number') &&
    isTimestamp(value.completedAt) &&
    (value.confirmed === undefined || typeof value.confirmed === 'boolean')
  )
}

export function isOldBlockTimes(value: unknown): value is Record<string, number> {
  return (
    isRecord(value) &&
    !Array.isArray(value) &&
    Object.values(value).every(
      (seconds) => typeof seconds === 'number' && seconds >= 0 && Number.isFinite(seconds),
    )
  )
}

/** The fields of a session other than its prescription, items and block times. */
export function hasOldSessionFields(value: Record<string, unknown>): boolean {
  return (
    typeof value.id === 'string' &&
    typeof value.routineId === 'string' &&
    typeof value.routineName === 'string' &&
    isTimestamp(value.startedAt) &&
    isTimestamp(value.finishedAt) &&
    typeof value.durationSeconds === 'number' &&
    Array.isArray(value.prescription) &&
    Array.isArray(value.items) &&
    typeof value.notes === 'string' &&
    (value.plan === null || isSessionPlanContext(value.plan))
  )
}

export function isOldSession(value: unknown): value is WorkoutSession {
  return (
    isRecord(value) &&
    hasOldSessionFields(value) &&
    (value.prescription as unknown[]).every(isOldBlock) &&
    (value.items as unknown[]).every(isOldItem) &&
    (value.blockTimes === undefined || isOldBlockTimes(value.blockTimes))
  )
}

function isSetEntry(value: unknown): value is SetEntry {
  if (!isRecord(value)) {
    return false
  }

  return (
    (value.value === null || typeof value.value === 'number') &&
    (value.weightKg === null || typeof value.weightKg === 'number') &&
    typeof value.done === 'boolean' &&
    (value.completedAt === null || typeof value.completedAt === 'number') &&
    (value.side === null || value.side === 'left' || value.side === 'right') &&
    (value.rpe === null || typeof value.rpe === 'number') &&
    (value.durationSeconds === null || typeof value.durationSeconds === 'number') &&
    (value.confirmed === undefined || typeof value.confirmed === 'boolean')
  )
}

function isEntriesRecord(value: unknown): value is Record<string, SetEntry[]> {
  if (!isRecord(value)) {
    return false
  }

  return Object.values(value).every(
    (entries) => Array.isArray(entries) && entries.every(isSetEntry),
  )
}

function isSessionLoads(value: unknown): value is SessionLoads {
  return (
    isRecord(value) &&
    Object.values(value).every((load) => load === null || typeof load === 'number')
  )
}

function isActivitySpec(value: unknown, nested = false): value is ActivitySpec {
  if (!isRecord(value)) {
    return false
  }

  switch (value.kind) {
    case 'rest':
      return !nested && typeof value.seconds === 'number'
    case 'ready':
      return (
        !nested &&
        typeof value.seconds === 'number' &&
        typeof value.asked === 'boolean' &&
        (value.then === undefined ||
          (isRecord(value.then) &&
            isActivitySpec(value.then.spec, true) &&
            typeof value.then.elapsed === 'number' &&
            Number.isFinite(value.then.elapsed) &&
            value.then.elapsed >= 0))
      )
    case 'hold':
      return (
        typeof value.key === 'string' &&
        typeof value.index === 'number' &&
        typeof value.seconds === 'number'
      )
    case 'round':
      return (
        typeof value.blockId === 'string' &&
        typeof value.roundIndex === 'number' &&
        typeof value.seconds === 'number' &&
        (value.cued === undefined || typeof value.cued === 'number')
      )
    case 'block':
      return (
        typeof value.blockId === 'string' &&
        (value.seconds === null || typeof value.seconds === 'number') &&
        (value.capCued === undefined || typeof value.capCued === 'boolean') &&
        (value.reported === undefined || typeof value.reported === 'number')
      )
    default:
      return false
  }
}

function isActivity(value: unknown): value is Activity {
  return isRecord(value) && typeof value.startedAt === 'number' && isActivitySpec(value)
}

function isLoggedAway(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.blockId === 'string' &&
    Array.isArray(value.sets) &&
    value.sets.every(
      (set) => isRecord(set) && typeof set.key === 'string' && typeof set.index === 'number',
    )
  )
}

function isBlockElapsed(value: unknown): boolean {
  return isRecord(value) && Object.values(value).every((seconds) => typeof seconds === 'number')
}

export function isOldActiveWorkout(value: unknown): value is ActiveWorkout {
  if (!isRecord(value) || !isOldRoutine(value.routine)) {
    return false
  }

  const ids = value.routine.blocks.map((block) => block.id)

  return (
    Array.isArray(value.blockOrder) &&
    value.blockOrder.length === ids.length &&
    value.blockOrder.every((id) => typeof id === 'string' && ids.includes(id)) &&
    (value.startedAt === null || typeof value.startedAt === 'number') &&
    (value.pausedAt === null || typeof value.pausedAt === 'number') &&
    typeof value.pausedMs === 'number' &&
    (value.activity === null || isActivity(value.activity)) &&
    typeof value.autoContinue === 'boolean' &&
    isBlockElapsed(value.blockElapsed) &&
    (value.loggedAway === null || isLoggedAway(value.loggedAway)) &&
    isEntriesRecord(value.entries) &&
    isSessionLoads(value.loads) &&
    (value.readySeconds === undefined || isReadySeconds(value.readySeconds)) &&
    (value.plan === null || isSessionPlanContext(value.plan))
  )
}

// --- Helpers --------------------------------------------------------------------------------

const secondsPerUnit: Record<Exclude<Metric, 'time' | 'distance'>, number> = {
  reps: 4,
  calories: 4,
}

const defaultSecondsPerMeter = 0.36

function targetSeconds(
  target: Pick<Target, 'metric' | 'value'>,
  secondsPerMeter = defaultSecondsPerMeter,
): number {
  switch (target.metric) {
    case 'time':
      return target.value
    case 'distance':
      return target.value * secondsPerMeter
    default:
      return target.value * secondsPerUnit[target.metric]
  }
}

/** Entries one exercise produces per occurrence: two when the target is per side. */
export function exerciseSides(exercise: Pick<Exercise, 'perSide'>): number {
  return exercise.perSide ? 2 : 1
}

/** Seconds of work one occurrence of an exercise takes, both sides included. */
export function exerciseSeconds(exercise: Exercise): number {
  const pace = catalogExercise(exercise.ref)?.paceSecondsPerMeter ?? defaultSecondsPerMeter
  return targetSeconds(exercise.target, pace) * exerciseSides(exercise)
}

/** Side of the entry at `index`, alternating left/right for per-side work. */
export function entrySide(exercise: Pick<Exercise, 'perSide'>, index: number): Side | null {
  if (!exercise.perSide) {
    return null
  }

  return index % 2 === 0 ? 'left' : 'right'
}

/** The set or round the entry at `index` belongs to. */
export function entryOccurrence(exercise: Pick<Exercise, 'perSide'>, index: number): number {
  return Math.floor(index / exerciseSides(exercise))
}

export function blockExercises(block: RoutineBlock): Exercise[] {
  switch (block.kind) {
    case 'sets':
      return [block.exercise]
    case 'interval':
      return []
    default:
      return block.exercises
  }
}

/** How many times each entry of `blockEntryKeys` is performed; 0 for an AMRAP. */
export function blockOccurrences(block: RoutineBlock): number {
  switch (block.kind) {
    case 'sets':
      return block.sets
    case 'amrap':
      return 0
    case 'ladder':
      return block.scheme.length
    default:
      return block.rounds
  }
}

/** Storage keys of the live entries: exercise ids, or the block id for open formats. */
export function blockEntryKeys(block: RoutineBlock): string[] {
  switch (block.kind) {
    case 'interval':
    case 'amrap':
    case 'emom':
      return [block.id]
    default:
      return blockExercises(block).map((exercise) => exercise.id)
  }
}

/** Work units one occurrence of a block covers: one per exercise and side. */
function blockSideUnits(block: RoutineBlock): number {
  return blockExercises(block).reduce((sum, exercise) => sum + exerciseSides(exercise), 0)
}

export function blockTotalEntries(block: RoutineBlock): number {
  switch (block.kind) {
    case 'sets':
      return block.sets * exerciseSides(block.exercise)
    case 'interval':
      return block.rounds
    case 'amrap':
      return 0
    default:
      return blockOccurrences(block) * blockSideUnits(block)
  }
}

/** One stretch of work inside a timed round, in seconds from the start of the round. */
export type RoundPhase = { startsAt: number; endsAt: number }

function phasesOf(exercises: Exercise[], changeSeconds: number): RoundPhase[] {
  const phases: RoundPhase[] = []
  let at = 0

  exercises.forEach((exercise, index) => {
    if (index > 0) {
      at += changeSeconds
    }

    // Reps are counted by the user, so both sides share one phase. A hold needs a signal to switch.
    const parts = exercise.perSide && exercise.target.metric === 'time' ? 2 : 1
    const seconds = exerciseSeconds(exercise) / parts

    for (let part = 0; part < parts; part += 1) {
      phases.push({ startsAt: at, endsAt: at + seconds })
      at += seconds
    }
  })

  return phases
}

/**
 * How a timed round is called out exercise by exercise: a circuit with time to change
 * stations, or a set that holds each side. Null when the round is one stretch at the
 * user's own pace or its clock is too short for the work.
 */
export function blockRoundPhases(block: RoutineBlock): RoundPhase[] | null {
  let phases: RoundPhase[] = []
  let roundSeconds = 0

  if (
    block.kind === 'circuit' &&
    block.roundDurationSeconds !== null &&
    block.restBetweenExercisesSeconds > 0
  ) {
    phases = phasesOf(block.exercises, block.restBetweenExercisesSeconds)
    roundSeconds = block.roundDurationSeconds
  } else if (block.kind === 'sets' && block.setDurationSeconds !== null) {
    phases = phasesOf([block.exercise], 0)
    roundSeconds = block.setDurationSeconds
  }

  const last = phases.at(-1)
  return last && phases.length > 1 && last.endsAt <= roundSeconds ? phases : null
}
