import { addDays, localDateKey, mondayOf } from './dateKey'
import type { TrainingPlan } from './plans'
import type { WorkoutSession } from './routines'

type DoneWorkout = Pick<WorkoutSession, 'routineId' | 'finishedAt'>

/** When each routine was last finished, by routine id. */
export function lastFinished(sessions: readonly DoneWorkout[]): Map<string, string> {
  const last = new Map<string, string>()
  for (const { routineId, finishedAt } of sessions) {
    if (finishedAt > (last.get(routineId) ?? '')) {
      last.set(routineId, finishedAt)
    }
  }
  return last
}

/** The routines whose workouts count for one of the plan's: itself and those it replaced. */
function countedIds(plan: TrainingPlan, routineId: string): string[] {
  return [routineId, ...(plan.replaced?.[routineId] ?? [])]
}

export type PlanTurn = {
  routineId: string
  /** When it was last finished, or null when it never was. */
  lastFinishedAt: string | null
}

/** The plan's routines in its own order, with when each was last done. */
export function planTurns(plan: TrainingPlan, sessions: readonly DoneWorkout[]): PlanTurn[] {
  const last = lastFinished(sessions)

  return plan.routineIds.map((routineId) => ({
    routineId,
    lastFinishedAt: countedIds(plan, routineId).reduce<string | null>((latest, id) => {
      const finishedAt = last.get(id)
      return finishedAt !== undefined && finishedAt > (latest ?? '') ? finishedAt : latest
    }, null),
  }))
}

/**
 * The plan's routines in the order they come up: those never done first, in the order of the plan,
 * then the one done longest ago. A workout counts by its routine, wherever it was started from.
 */
export function planQueue(plan: TrainingPlan, sessions: readonly DoneWorkout[]): PlanTurn[] {
  // The sort is stable, so ties keep the order of the plan.
  return planTurns(plan, sessions).sort((a, b) =>
    (a.lastFinishedAt ?? '').localeCompare(b.lastFinishedAt ?? ''),
  )
}

/** Whether a workout of this routine counts for the plan. */
export function countsForPlan(plan: TrainingPlan, routineId: string): boolean {
  return plan.routineIds.some((id) => countedIds(plan, id).includes(routineId))
}

/** Workouts done with the plan, from the day it was made on, and those of this calendar week. */
export function planCounts(
  plan: TrainingPlan,
  sessions: readonly DoneWorkout[],
  today: string,
): { done: number; thisWeek: number } {
  const firstDay = localDateKey(new Date(plan.createdAt))
  const monday = mondayOf(today)
  const days = sessions
    .filter(({ routineId }) => countsForPlan(plan, routineId))
    .map(({ finishedAt }) => localDateKey(new Date(finishedAt)))
    .filter((day) => day >= firstDay)

  return { done: days.length, thisWeek: days.filter((day) => day >= monday).length }
}

/** From this many times a week on, some workouts fall on consecutive days. */
const DAILY_FROM = 4

/** Whether the plan leaves a day between workouts. */
export function leavesDayBetween({ timesPerWeek }: Pick<TrainingPlan, 'timesPerWeek'>): boolean {
  return timesPerWeek < DAILY_FROM
}

/** Why today can be a day of rest: enough was done today, yesterday or in the last seven days. */
export type RestReason = 'today' | 'yesterday' | 'week'

export function restReason(
  plan: Pick<TrainingPlan, 'timesPerWeek'>,
  sessions: readonly DoneWorkout[],
  today: string,
): RestReason | null {
  const trained = new Set(sessions.map(({ finishedAt }) => localDateKey(new Date(finishedAt))))
  if (trained.has(today)) {
    return 'today'
  }
  if (leavesDayBetween(plan) && trained.has(addDays(today, -1))) {
    return 'yesterday'
  }

  const lastDays = [1, 2, 3, 4, 5, 6].filter((days) => trained.has(addDays(today, -days)))
  return lastDays.length >= plan.timesPerWeek ? 'week' : null
}
