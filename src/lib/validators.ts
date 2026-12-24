import { equipmentIds, sportIds } from '@/data/exercises'
import { easeOnAreaIds, experienceLevelIds, generatorGoalIds } from '@/data/planTemplates'
import { isBlockKind, type BlockKind } from './blocks'
import { isMetric } from './metrics'
import type { LoggedResult } from './loggedResults'
import type { TrainingPlan } from './plans'
import type {
  ActiveWorkout,
  PerformedItem,
  RoundTimer,
  Routine,
  RoutineBlock,
  SessionLoads,
  SessionPlanContext,
  SetEntry,
  StoredTimer,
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
    (value.libraryId === undefined ||
      value.libraryId === null ||
      typeof value.libraryId === 'string') &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string'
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
    typeof value.completedAt === 'string'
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

function isPlanGeneratorConfig(value: unknown): boolean {
  if (!isRecord(value) || !isRecord(value.options) || typeof value.seed !== 'number') {
    return false
  }

  // Tolerated when missing: plans stored before the kind of plan was recorded.
  if (value.custom !== undefined && typeof value.custom !== 'boolean') {
    return false
  }

  const options = value.options
  return (
    generatorGoalIds.some((id) => id === options.goal) &&
    (options.sport === null || sportIds.some((id) => id === options.sport)) &&
    experienceLevelIds.some((id) => id === options.experience) &&
    Array.isArray(options.weekdays) &&
    options.weekdays.length > 0 &&
    options.weekdays.every(
      (day) => typeof day === 'number' && Number.isInteger(day) && day >= 1 && day <= 7,
    ) &&
    typeof options.sessionMinutes === 'number' &&
    isStringArrayOf(options.equipment, equipmentIds) &&
    isStringArrayOf(options.easeOn, easeOnAreaIds)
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
    typeof value.startDate === 'string' &&
    isPlanDays(value.days) &&
    // Tolerated when missing: plans that were never archived or re-planned.
    (value.archivedAt === undefined ||
      value.archivedAt === null ||
      typeof value.archivedAt === 'string') &&
    (value.dayHistory === undefined ||
      (Array.isArray(value.dayHistory) &&
        value.dayHistory.every(
          (change) =>
            isRecord(change) && typeof change.until === 'string' && isPlanDays(change.days),
        ))) &&
    (value.status === 'active' || value.status === 'archived') &&
    // Tolerated when missing: plans stored before the generator existed.
    (value.generator === undefined ||
      value.generator === null ||
      isPlanGeneratorConfig(value.generator)) &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string'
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
    typeof value.performedAt === 'string' &&
    typeof value.createdAt === 'string'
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
    typeof value.startedAt === 'string' &&
    typeof value.finishedAt === 'string' &&
    typeof value.durationSeconds === 'number' &&
    Array.isArray(value.prescription) &&
    value.prescription.every(isRoutineBlock) &&
    Array.isArray(value.items) &&
    value.items.every(isPerformedItem) &&
    typeof value.notes === 'string' &&
    (value.plan === null || isSessionPlanContext(value.plan))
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
    (value.durationSeconds === null || typeof value.durationSeconds === 'number')
  )
}

function isStoredTimer(value: unknown): value is StoredTimer {
  if (!isRecord(value)) {
    return false
  }

  return (
    (value.startedAt === null || typeof value.startedAt === 'number') &&
    typeof value.elapsed === 'number'
  )
}

function isRoundTimer(value: unknown): value is RoundTimer {
  if (!isRecord(value)) {
    return false
  }

  return (
    typeof value.blockId === 'string' &&
    typeof value.roundIndex === 'number' &&
    typeof value.endsAt === 'number' &&
    (value.pausedMs === undefined || typeof value.pausedMs === 'number')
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

function isBlockTimers(value: unknown): value is Record<string, StoredTimer> {
  return isRecord(value) && Object.values(value).every(isStoredTimer)
}

export function isActiveWorkout(value: unknown): value is ActiveWorkout {
  if (!isRecord(value)) {
    return false
  }

  return (
    typeof value.routineId === 'string' &&
    (value.startedAt === null || typeof value.startedAt === 'number') &&
    isEntriesRecord(value.entries) &&
    (value.restEndsAt === null || typeof value.restEndsAt === 'number') &&
    (value.workEndsAt === null || typeof value.workEndsAt === 'number') &&
    (value.roundTimer === null || isRoundTimer(value.roundTimer)) &&
    (value.armed === undefined || typeof value.armed === 'boolean') &&
    isBlockTimers(value.blockTimers) &&
    isSessionLoads(value.loads) &&
    (value.plan === null || isSessionPlanContext(value.plan))
  )
}
