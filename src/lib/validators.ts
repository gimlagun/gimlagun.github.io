import { equipmentIds, sportIds } from '@/data/exercises'
import { easeOnAreaIds, experienceLevelIds, generatorGoalIds } from '@/data/planTemplates'
import { isBlockKind, type BlockKind } from './blocks'
import { isDateKey } from './dateKey'
import { isMetric } from './metrics'
import type { LoggedResult } from './loggedResults'
import type { TrainingPlan } from './plans'
import type {
  Activity,
  ActivitySpec,
  ActiveWorkout,
  PerformedItem,
  Routine,
  RoutineBlock,
  SessionLoads,
  SessionPlanContext,
  SetEntry,
  WorkoutSession,
} from './routines'

/**
 * Runtime shape checks for everything that crosses a boundary as `unknown`:
 * browser storage, imported backups. Keeping them here means a stored value and
 * an imported file are held to the same contract.
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/** A timestamp the screens format or sort: text that Date can read. */
export function isTimestamp(value: unknown): value is string {
  return typeof value === 'string' && !Number.isNaN(new Date(value).getTime())
}

export function isTarget(value: unknown): boolean {
  if (!isRecord(value)) {
    return false
  }

  return (
    isMetric(value.metric) &&
    typeof value.value === 'number' &&
    (value.weightKg === null || typeof value.weightKg === 'number')
  )
}

export function isExerciseRef(value: unknown): boolean {
  if (!isRecord(value)) {
    return false
  }

  if (value.source === 'catalog') {
    return (
      typeof value.catalogId === 'string' && (value.name === null || typeof value.name === 'string')
    )
  }

  if (value.source === 'custom') {
    return typeof value.name === 'string' && typeof value.description === 'string'
  }

  return false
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

/** One validator per kind: a new block kind fails the type check here instead of failing imports. */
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

export function isRoutineBlock(value: unknown): value is RoutineBlock {
  if (!isRecord(value) || typeof value.id !== 'string' || !isBlockKind(value.kind)) {
    return false
  }

  return blockValidators[value.kind](value)
}

/** Seconds to get into position: a finite number from 0 to 120. */
export function isReadySeconds(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 120
}

export function isRoutine(value: unknown): value is Routine {
  if (!isRecord(value)) {
    return false
  }

  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.description === 'string' &&
    Array.isArray(value.blocks) &&
    value.blocks.every(isRoutineBlock) &&
    // Tolerated when missing: data stored before library routines existed.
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

function isPerformedItem(value: unknown): value is PerformedItem {
  if (!isRecord(value) || !isRecord(value.actual)) {
    return false
  }

  return (
    typeof value.blockId === 'string' &&
    typeof value.exerciseName === 'string' &&
    (value.catalogId === null || typeof value.catalogId === 'string') &&
    typeof value.roundIndex === 'number' &&
    typeof value.setIndex === 'number' &&
    (value.side === null || value.side === 'left' || value.side === 'right') &&
    isTarget(value.target) &&
    (value.actual.value === null || typeof value.actual.value === 'number') &&
    (value.actual.weightKg === null || typeof value.actual.weightKg === 'number') &&
    (value.actual.rpe === null || typeof value.actual.rpe === 'number') &&
    (value.actual.durationSeconds === null || typeof value.actual.durationSeconds === 'number') &&
    isTimestamp(value.completedAt) &&
    (value.confirmed === undefined || typeof value.confirmed === 'boolean')
  )
}

export function isSessionPlanContext(value: unknown): value is SessionPlanContext {
  if (!isRecord(value)) {
    return false
  }

  return (
    typeof value.planId === 'string' &&
    typeof value.planName === 'string' &&
    typeof value.weekIndex === 'number' &&
    typeof value.weekday === 'number' &&
    (value.date === undefined || typeof value.date === 'string')
  )
}

function isStringArrayOf(value: unknown, allowed: readonly string[]): boolean {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === 'string' && allowed.includes(item))
  )
}

function isPlanAnswers(value: unknown): boolean {
  return (
    isRecord(value) &&
    experienceLevelIds.some((id) => id === value.experience) &&
    typeof value.sessionMinutes === 'number' &&
    isStringArrayOf(value.equipment, equipmentIds) &&
    isStringArrayOf(value.easeOn, easeOnAreaIds)
  )
}

export function isPlanGeneratorConfig(value: unknown): boolean {
  if (!isRecord(value) || !isRecord(value.options) || typeof value.seed !== 'number') {
    return false
  }

  // Tolerated when missing: plans stored before the kind of plan was recorded.
  if (value.custom !== undefined && typeof value.custom !== 'boolean') {
    return false
  }

  const options = value.options
  if (options.balance !== undefined && typeof options.balance !== 'boolean') {
    return false
  }

  return (
    generatorGoalIds.some((id) => id === options.goal) &&
    (options.sport === null || sportIds.some((id) => id === options.sport)) &&
    Array.isArray(options.weekdays) &&
    options.weekdays.length > 0 &&
    options.weekdays.every(
      (day) => typeof day === 'number' && Number.isInteger(day) && day >= 1 && day <= 7,
    ) &&
    isPlanAnswers(options)
  )
}

function isPlanDays(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.every(
      (day) =>
        isRecord(day) &&
        typeof day.weekday === 'number' &&
        (day.routineId === null || typeof day.routineId === 'string'),
    )
  )
}

export function isTrainingPlan(value: unknown): value is TrainingPlan {
  if (!isRecord(value)) {
    return false
  }

  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.description === 'string' &&
    isDateKey(value.startDate) &&
    isPlanDays(value.days) &&
    // Tolerated when missing: plans that were never archived or re-planned.
    (value.archivedAt === undefined || value.archivedAt === null || isDateKey(value.archivedAt)) &&
    (value.dayHistory === undefined ||
      (Array.isArray(value.dayHistory) &&
        value.dayHistory.every(
          (change) => isRecord(change) && isDateKey(change.until) && isPlanDays(change.days),
        ))) &&
    (value.status === 'active' || value.status === 'archived') &&
    // Tolerated when missing: plans stored before the generator existed.
    (value.generator === undefined ||
      value.generator === null ||
      isPlanGeneratorConfig(value.generator)) &&
    // Missing on plans that were not made with AI.
    (value.answers === undefined || value.answers === null || isPlanAnswers(value.answers)) &&
    isTimestamp(value.createdAt) &&
    isTimestamp(value.updatedAt)
  )
}

export function isLoggedResult(value: unknown): value is LoggedResult {
  if (!isRecord(value)) {
    return false
  }

  return (
    typeof value.id === 'string' &&
    typeof value.exerciseName === 'string' &&
    (value.catalogId === null || typeof value.catalogId === 'string') &&
    isMetric(value.metric) &&
    Array.isArray(value.sets) &&
    value.sets.every(
      (set) =>
        isRecord(set) &&
        typeof set.value === 'number' &&
        (set.weightKg === null || typeof set.weightKg === 'number'),
    ) &&
    isTimestamp(value.performedAt) &&
    isTimestamp(value.createdAt)
  )
}

export function isWorkoutSession(value: unknown): value is WorkoutSession {
  if (!isRecord(value)) {
    return false
  }

  return (
    typeof value.id === 'string' &&
    typeof value.routineId === 'string' &&
    typeof value.routineName === 'string' &&
    isTimestamp(value.startedAt) &&
    isTimestamp(value.finishedAt) &&
    typeof value.durationSeconds === 'number' &&
    Array.isArray(value.prescription) &&
    value.prescription.every(isRoutineBlock) &&
    Array.isArray(value.items) &&
    value.items.every(isPerformedItem) &&
    typeof value.notes === 'string' &&
    (value.plan === null || isSessionPlanContext(value.plan)) &&
    (value.blockTimes === undefined || isBlockTimes(value.blockTimes))
  )
}

function isBlockTimes(value: unknown): value is Record<string, number> {
  return (
    isRecord(value) &&
    !Array.isArray(value) &&
    Object.values(value).every(
      (seconds) => typeof seconds === 'number' && seconds >= 0 && Number.isFinite(seconds),
    )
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

function isSessionLoads(value: unknown): value is SessionLoads {
  return (
    isRecord(value) &&
    Object.values(value).every((load) => load === null || typeof load === 'number')
  )
}

/** Entries are stored per exercise (or block) id, one array of live sets each. */
function isEntriesRecord(value: unknown): value is Record<string, SetEntry[]> {
  if (!isRecord(value)) {
    return false
  }

  return Object.values(value).every(
    (entries) => Array.isArray(entries) && entries.every(isSetEntry),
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

function isLoggedAway(value: unknown): value is NonNullable<ActiveWorkout['loggedAway']> {
  return (
    isRecord(value) &&
    typeof value.blockId === 'string' &&
    Array.isArray(value.sets) &&
    value.sets.every(
      (set) => isRecord(set) && typeof set.key === 'string' && typeof set.index === 'number',
    )
  )
}

function isBlockElapsed(value: unknown): value is Record<string, number> {
  return isRecord(value) && Object.values(value).every((seconds) => typeof seconds === 'number')
}

export function isActiveWorkout(value: unknown): value is ActiveWorkout {
  if (!isRecord(value) || !isRoutine(value.routine)) {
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
