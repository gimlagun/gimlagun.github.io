import type { EquipmentId } from '@/data/exercises'
import { limitationRules, type EaseOnArea, type ExperienceLevel } from '@/data/planTemplates'
import { addDays, localDateKey } from './dateKey'
import type { LoggedResult } from './loggedResults'
import { countsForPlan, planCounts } from './planOrder'
import type { TrainingPlan } from './plans'
import type { ProfileAnswers } from './profile'
import type { WorkoutSession } from './routines'

/** One jump for power, or the distance in 12 minutes, always done in the same way, for endurance. */
export const checkTestIds = ['jump', 'run', 'walk', 'row', 'bike'] as const

export type CheckTestId = (typeof checkTestIds)[number]

/** The check a plan goes with: the user's choice and the logged results it has so far. */
export type PlanCheck = {
  test: CheckTestId
  /** Ids of logged results. One that was deleted since does not count. */
  resultIds: string[]
}

type CheckTest = {
  /** Who should not do this exercise should not do the check either. */
  exerciseId: string
  equipment: EquipmentId | null
  /** What can be typed: centimeters for the jump, meters for the rest. */
  range: { min: number; max: number }
}

const twelveMinutes = { min: 200, max: 12_000 }

const checkTests: Record<CheckTestId, CheckTest> = {
  jump: { exerciseId: 'broad-jump', equipment: null, range: { min: 30, max: 400 } },
  run: { exerciseId: 'running', equipment: null, range: twelveMinutes },
  walk: { exerciseId: 'walking', equipment: null, range: twelveMinutes },
  row: { exerciseId: 'rowing', equipment: 'rower', range: twelveMinutes },
  bike: { exerciseId: 'cycling', equipment: 'bike', range: twelveMinutes },
}

export function checkRange(test: CheckTestId): { min: number; max: number } {
  return checkTests[test].range
}

/** Results are logged in meters, and a jump is measured in centimeters. */
export function toLoggedMeters(test: CheckTestId, typed: number): number {
  return test === 'jump' ? Math.round(typed) / 100 : Math.round(typed)
}

export function fromLoggedMeters(test: CheckTestId, meters: number): number {
  return Math.round(test === 'jump' ? meters * 100 : meters)
}

/** Days until the check is repeated. */
export const CHECK_AFTER_DAYS = 28

/** With fewer workouts of the plan since the first result, the home does not bring it up again. */
const MIN_WORKOUTS_BETWEEN = 4

/** The home offers the check only while the plan is this new: later it says little about it. */
const OFFER_DAYS = 14

/** Smaller differences happen from one day to another: docs/routine-criteria.md, "Checking a plan". */
const SAME_JUMP_CM = 10
const SAME_DISTANCE_SHARE = 0.05

/** The checks somebody can do. A jump needs a known level over beginner. */
export function availableChecks(
  plan: Pick<TrainingPlan, 'generator' | 'answers'>,
  profile: ProfileAnswers | null,
): CheckTestId[] {
  const answers = plan.generator?.options ?? plan.answers ?? null
  const experience: ExperienceLevel | null = profile?.experience ?? answers?.experience ?? null
  const easeOn: EaseOnArea[] = profile?.easeOn ?? answers?.easeOn ?? []
  const equipment = profile?.equipment ?? answers?.equipment ?? null

  return checkTestIds.filter((id) => {
    const test = checkTests[id]
    if (id === 'jump' && (experience === null || experience === 'beginner')) {
      return false
    }
    if (test.equipment && equipment && !equipment.includes(test.equipment)) {
      return false
    }
    return !easeOn.some((area) => limitationRules[area].excludeIds.includes(test.exerciseId))
  })
}

export type CheckChange = 'more' | 'same' | 'less'

/** Compares two results as typed, and takes a small difference for none. */
export function checkChange(test: CheckTestId, first: number, second: number): CheckChange {
  const difference = second - first
  const enough = test === 'jump' ? SAME_JUMP_CM : first * SAME_DISTANCE_SHARE
  if (Math.abs(difference) < enough) {
    return 'same'
  }
  return difference > 0 ? 'more' : 'less'
}

export type CheckResult = { value: number; performedAt: string }

export type CheckState =
  | { step: 'offer'; tests: CheckTestId[]; remind: boolean }
  | { step: 'first'; test: CheckTestId; remind: boolean }
  | { step: 'wait'; test: CheckTestId; first: CheckResult; from: string; remind: false }
  | { step: 'second'; test: CheckTestId; first: CheckResult; remind: boolean }
  | {
      step: 'done'
      test: CheckTestId
      first: CheckResult
      second: CheckResult
      change: CheckChange
      remind: false
    }

/**
 * Where a plan is with its check, or null when there is nothing to show: the user said no, or can
 * do none. `remind` says whether the home may bring it up; the plan's page shows it anyway.
 */
export function checkState(
  plan: TrainingPlan,
  sessions: readonly Pick<WorkoutSession, 'routineId' | 'finishedAt'>[],
  loggedResults: readonly LoggedResult[],
  profile: ProfileAnswers | null,
  today: string,
): CheckState | null {
  if (plan.check === null) {
    return null
  }

  const tests = availableChecks(plan, profile)
  const isNew = today <= addDays(localDateKey(new Date(plan.createdAt)), OFFER_DAYS)
  // Never before the first workout: that one matters more.
  const remindStart = isNew && planCounts(plan, sessions, today).done > 0

  const { test, resultIds } = plan.check ?? { test: null, resultIds: [] }
  const [first, second] = test
    ? loggedResults
        .filter(({ id, sets }) => resultIds.includes(id) && sets.length > 0)
        .sort((a, b) => a.performedAt.localeCompare(b.performedAt))
        .map(({ sets, performedAt }) => ({
          value: fromLoggedMeters(test, Math.max(...sets.map(({ value }) => value))),
          performedAt,
        }))
    : []

  if (test && first && second) {
    const change = checkChange(test, first.value, second.value)
    return { step: 'done', test, first, second, change, remind: false }
  }
  // The answers may have changed since: a check that no longer suits is not asked for again.
  if (test && first) {
    if (!tests.includes(test)) {
      return null
    }
    const firstDay = localDateKey(new Date(first.performedAt))
    const from = addDays(firstDay, CHECK_AFTER_DAYS)
    if (today < from) {
      return { step: 'wait', test, first, from, remind: false }
    }
    const workouts = sessions.filter(
      ({ routineId, finishedAt }) =>
        countsForPlan(plan, routineId) && localDateKey(new Date(finishedAt)) > firstDay,
    )
    return { step: 'second', test, first, remind: workouts.length >= MIN_WORKOUTS_BETWEEN }
  }
  if (test && tests.includes(test)) {
    return { step: 'first', test, remind: remindStart }
  }
  return tests.length > 0 ? { step: 'offer', tests, remind: remindStart } : null
}
