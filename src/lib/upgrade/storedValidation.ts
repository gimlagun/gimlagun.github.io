import { isBlock } from '../blockValidation'
import { isMetric } from '../metrics'
import type { StoredRoutine, StoredSession } from '../storedModel'
import { isReadySeconds, isRecord, isSessionPlanContext, isTimestamp } from '../validators'

/**
 * The checks of stored routines and sessions in the new block model, as tolerant as the app was
 * about missing optional fields. Blocks are held to `isBlock`.
 */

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

/** The target of an item: what was asked at the time, one number, a range or as many as possible. */
export function isStoredTarget(value: unknown): boolean {
  return (
    isRecord(value) &&
    isMetric(value.metric) &&
    isAmount(value.value) &&
    (value.weightKg === null || isNumber(value.weightKg)) &&
    (value.rpe === null || (isNumber(value.rpe) && value.rpe >= 1 && value.rpe <= 10))
  )
}

export function isStoredRoutine(value: unknown): value is StoredRoutine {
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

/** The fields of an item except its target, and whether the target is the new kind. */
export function isStoredItem(value: unknown): boolean {
  return isRecord(value) && hasItemFields(value) && isStoredTarget(value.target)
}

function hasItemFields(value: Record<string, unknown>): boolean {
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

function isBlockTimes(value: unknown): boolean {
  return (
    isRecord(value) &&
    !Array.isArray(value) &&
    Object.values(value).every(
      (times) =>
        Array.isArray(times) &&
        times.every((seconds) => typeof seconds === 'number' && seconds >= 0 && isNumber(seconds)),
    )
  )
}

export function isStoredSession(value: unknown): value is StoredSession {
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
    value.items.every(isStoredItem) &&
    typeof value.notes === 'string' &&
    (value.plan === null || isSessionPlanContext(value.plan)) &&
    (value.blockTimes === undefined || isBlockTimes(value.blockTimes))
  )
}
