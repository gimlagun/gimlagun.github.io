import { equipmentIds, sportIds } from '@/data/exercises'
import {
  easeOnAreaIds,
  experienceLevelIds,
  generatorGoalIds,
  otherCardioIds,
} from '@/data/planTemplates'
import { entryCount, entryPosition } from './blockHelpers'
import { isBlock } from './blockValidation'
import { isDateKey } from './dateKey'
import { isMetric } from './metrics'
import type { LoggedResult } from './loggedResults'
import type { TrainingPlan } from './plans'
import type { PerformedItem, Routine, SessionPlanContext, WorkoutSession } from './routines'
import type { Position, Run, RunEntry, RunRoutine } from './runState'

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

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

function isAmount(value: unknown): boolean {
  if (value === null) {
    return true
  }
  if (isNumber(value)) {
    return value >= 0
  }

  return (
    isRecord(value) &&
    isNumber(value.min) &&
    value.min >= 0 &&
    (value.max === null || (isNumber(value.max) && value.max >= value.min))
  )
}

/** The target of an exercise or an item: one number, a range or as many as possible. */
export function isTarget(value: unknown): boolean {
  return (
    isRecord(value) &&
    isMetric(value.metric) &&
    isAmount(value.value) &&
    (value.weightKg === null || isNumber(value.weightKg)) &&
    (value.rpe === null || (isNumber(value.rpe) && value.rpe >= 1 && value.rpe <= 10))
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
    value.blocks.every(isBlock) &&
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

/** One completed item of a session: what was asked, what was done and when. */
export function isPerformedItem(value: unknown): value is PerformedItem {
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

  if (
    options.otherCardio !== undefined &&
    !otherCardioIds.some((id) => id === options.otherCardio)
  ) {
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
    value.prescription.every(isBlock) &&
    Array.isArray(value.items) &&
    value.items.every(isPerformedItem) &&
    typeof value.notes === 'string' &&
    (value.plan === null || isSessionPlanContext(value.plan)) &&
    (value.blockTimes === undefined || isBlockTimes(value.blockTimes))
  )
}

/** Whole seconds of each finished for-time block, one per repeat. */
function isBlockTimes(value: unknown): boolean {
  return (
    isRecord(value) &&
    !Array.isArray(value) &&
    Object.values(value).every(
      (times) =>
        Array.isArray(times) && times.every((seconds) => isNumber(seconds) && seconds >= 0),
    )
  )
}

const isNullOr = (value: unknown, check: (value: unknown) => boolean): boolean =>
  value === null || check(value)

function isRunEntry(value: unknown): value is RunEntry {
  return (
    isRecord(value) &&
    isNullOr(value.value, isNumber) &&
    isNullOr(value.weightKg, isNumber) &&
    typeof value.done === 'boolean' &&
    isNullOr(value.completedAt, isNumber) &&
    (value.side === null || value.side === 'left' || value.side === 'right') &&
    isNullOr(value.rpe, isNumber) &&
    isNullOr(value.durationSeconds, isNumber) &&
    typeof value.confirmed === 'boolean'
  )
}

function isRecordOf(value: unknown, check: (item: unknown) => boolean): boolean {
  return isRecord(value) && !Array.isArray(value) && Object.values(value).every(check)
}

function isPosition(value: unknown): value is Position {
  if (!isRecord(value)) {
    return false
  }

  const lead = value.lead
  return (
    typeof value.segmentId === 'string' &&
    isNullOr(value.startedAt, isNumber) &&
    isNullOr(value.seconds, isNumber) &&
    (lead === null ||
      (isRecord(lead) &&
        isNumber(lead.startedAt) &&
        isNumber(lead.seconds) &&
        isNumber(lead.elapsed) &&
        lead.elapsed >= 0)) &&
    typeof value.workDone === 'boolean' &&
    typeof value.capCued === 'boolean'
  )
}

function isRunRoutine(value: unknown): value is RunRoutine {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.description === 'string' &&
    isNullOr(value.libraryRoutineId, (id) => typeof id === 'string') &&
    Array.isArray(value.blocks) &&
    value.blocks.every(isBlock) &&
    isTimestamp(value.updatedAt)
  )
}

function isLoggedAway(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.blockId === 'string' &&
    Array.isArray(value.sets) &&
    value.sets.every(
      (set) => isRecord(set) && typeof set.exerciseId === 'string' && isNumber(set.index),
    )
  )
}

/** Whether the entries have the sets the routine's own blocks ask for, each on its own side. */
function entriesFit(routine: RunRoutine, entries: Record<string, RunEntry[]>): boolean {
  const ids = new Set<string>()
  for (const block of routine.blocks) {
    for (const exercise of block.exercises) {
      const list = entries[exercise.id]
      if (
        ids.has(exercise.id) ||
        !Array.isArray(list) ||
        list.length !== entryCount(block, exercise) ||
        list.some((entry, index) => entry.side !== entryPosition(block, exercise, index).side)
      ) {
        return false
      }
      ids.add(exercise.id)
    }
  }

  return Object.keys(entries).length === ids.size
}

/** A workout in progress: every field, with entries that fit its own copy of the routine. */
export function isActiveWorkout(value: unknown): value is Run {
  if (!isRecord(value) || !isRunRoutine(value.routine)) {
    return false
  }

  const { routine } = value
  const ids = routine.blocks.map((block) => block.id)
  const entries = value.entries

  return (
    new Set(ids).size === ids.length &&
    Array.isArray(value.blockOrder) &&
    value.blockOrder.length === ids.length &&
    new Set(value.blockOrder).size === ids.length &&
    value.blockOrder.every((id) => typeof id === 'string' && ids.includes(id)) &&
    isReadySeconds(value.readySeconds) &&
    isNullOr(value.startedAt, isNumber) &&
    isNullOr(value.pausedAt, isNumber) &&
    isNumber(value.pausedMs) &&
    isNullOr(value.position, isPosition) &&
    isRecordOf(entries, (list) => Array.isArray(list) && list.every(isRunEntry)) &&
    entriesFit(routine, entries as Record<string, RunEntry[]>) &&
    isRecordOf(value.amrapRounds, isNumber) &&
    Array.isArray(value.amrapsOver) &&
    value.amrapsOver.every((id) => typeof id === 'string') &&
    isRecordOf(value.banked, isNumber) &&
    isNullOr(value.loggedAway, isLoggedAway) &&
    isRecordOf(
      value.loads,
      (weights) => Array.isArray(weights) && weights.every((weight) => isNullOr(weight, isNumber)),
    ) &&
    (value.plan === null || isSessionPlanContext(value.plan))
  )
}
