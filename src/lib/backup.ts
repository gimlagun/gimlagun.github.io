import { clearActiveWorkout } from './activeWorkout'
import { isBlockKind, type BlockKind } from './blocks'
import {
  clearLoggedResults,
  loadLoggedResults,
  saveLoggedResults,
  type LoggedResult,
} from './loggedResults'
import { isMetric } from './metrics'
import { clearPlans, loadPlans, savePlans, type TrainingPlan } from './plans'
import {
  clearRoutines,
  clearSessions,
  loadRoutines,
  loadSessions,
  saveRoutines,
  saveSessions,
  type PerformedItem,
  type Routine,
  type RoutineBlock,
  type SessionPlanContext,
  type WorkoutSession,
} from './routines'

export type Backup = {
  app: 'gimlagun'
  version: number
  exportedAt: string
  routines: Routine[]
  sessions: WorkoutSession[]
  plans: TrainingPlan[]
  loggedResults: LoggedResult[]
}

export function createBackup(): Backup {
  return {
    app: 'gimlagun',
    version: 5,
    exportedAt: new Date().toISOString(),
    routines: loadRoutines(),
    sessions: loadSessions(),
    plans: loadPlans(),
    loggedResults: loadLoggedResults(),
  }
}

export function backupFilename(date = new Date()): string {
  return `gimlagun-backup-${date.toISOString().slice(0, 10)}.json`
}

export function downloadBackup(backup: Backup): void {
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')

  anchor.href = url
  anchor.download = backupFilename()
  anchor.click()

  URL.revokeObjectURL(url)
}

export function parseBackup(raw: string): Backup | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }

  if (!isRecord(parsed)) {
    return null
  }

  const candidate = parsed as Record<string, unknown>
  if (
    candidate.app !== 'gimlagun' ||
    !Array.isArray(candidate.routines) ||
    !candidate.routines.every(isRoutine) ||
    !Array.isArray(candidate.sessions) ||
    !candidate.sessions.every(isWorkoutSession) ||
    !Array.isArray(candidate.plans) ||
    !candidate.plans.every(isTrainingPlan) ||
    !Array.isArray(candidate.loggedResults) ||
    !candidate.loggedResults.every(isLoggedResult)
  ) {
    return null
  }

  return {
    app: 'gimlagun',
    version: typeof candidate.version === 'number' ? candidate.version : 1,
    exportedAt:
      typeof candidate.exportedAt === 'string' ? candidate.exportedAt : new Date().toISOString(),
    routines: candidate.routines,
    sessions: candidate.sessions,
    plans: candidate.plans,
    loggedResults: candidate.loggedResults,
  }
}

export function applyBackup(backup: Backup): void {
  saveRoutines(backup.routines)
  saveSessions(backup.sessions)
  savePlans(backup.plans)
  saveLoggedResults(backup.loggedResults)
  clearActiveWorkout()
}

export function deleteAllData(): void {
  clearRoutines()
  clearSessions()
  clearPlans()
  clearLoggedResults()
  clearActiveWorkout()
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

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

function isExerciseRef(value: unknown): boolean {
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

function isRoutineBlock(value: unknown): value is RoutineBlock {
  if (!isRecord(value) || typeof value.id !== 'string' || !isBlockKind(value.kind)) {
    return false
  }

  return blockValidators[value.kind](value)
}

function isRoutine(value: unknown): value is Routine {
  if (!isRecord(value)) {
    return false
  }

  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.description === 'string' &&
    Array.isArray(value.blocks) &&
    value.blocks.every(isRoutineBlock) &&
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

function isSessionPlanContext(value: unknown): value is SessionPlanContext {
  if (!isRecord(value)) {
    return false
  }

  return (
    typeof value.planId === 'string' &&
    typeof value.planName === 'string' &&
    typeof value.weekIndex === 'number' &&
    typeof value.weekday === 'number'
  )
}

function isTrainingPlan(value: unknown): value is TrainingPlan {
  if (!isRecord(value)) {
    return false
  }

  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.description === 'string' &&
    typeof value.startDate === 'string' &&
    Array.isArray(value.days) &&
    value.days.every(
      (day) =>
        isRecord(day) &&
        typeof day.weekday === 'number' &&
        (day.routineId === null || typeof day.routineId === 'string'),
    ) &&
    (value.status === 'active' || value.status === 'archived') &&
    typeof value.createdAt === 'string' &&
    typeof value.updatedAt === 'string'
  )
}

function isLoggedResult(value: unknown): value is LoggedResult {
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

function isWorkoutSession(value: unknown): value is WorkoutSession {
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
