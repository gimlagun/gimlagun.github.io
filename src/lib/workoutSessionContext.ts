import type { TFunction } from 'i18next'
import {
  plannedRoutineId,
  planSlotContext,
  planSlotDate,
  planWeek,
  planWeekIndex,
} from '@/lib/planProgress'
import type { TrainingPlan } from '@/lib/plans'
import { loadLoggedResults, loggedResultItems } from '@/lib/loggedResults'
import { loadSessions } from '@/lib/routines'
import type { Routine, SessionPlanContext, WorkoutSession } from '@/lib/routines'
import type { Run } from '@/lib/runState'
import { runPhase } from '@/lib/runTimeline'
import type { PerformanceSource } from '@/lib/history'

export type AssignableSlot = {
  plan: TrainingPlan
  weekIndex: number
  weekday: number
  routineId: string
}

/** What the summary needs once the workout is over: the session and the workout it came from. */
export type FinishedWorkout = {
  session: WorkoutSession
  /** Frozen at the moment of finishing: the time on the summary does not count. */
  workout: Run
  wasPaused: boolean
}

export function planContextFromParams(
  params: URLSearchParams,
  routine: Routine,
  getPlan: (id: string) => TrainingPlan | undefined,
): SessionPlanContext | null {
  const planId = params.get('plan')
  if (!planId) {
    return null
  }

  const plan = getPlan(planId)
  const weekIndex = Number(params.get('week'))
  const weekday = Number(params.get('weekday'))

  if (
    !plan ||
    !Number.isInteger(weekIndex) ||
    weekIndex < 1 ||
    !Number.isInteger(weekday) ||
    weekday < 1 ||
    weekday > 7
  ) {
    return null
  }

  const date = planSlotDate(plan, weekIndex, weekday)
  if (plannedRoutineId(plan, date) !== routine.id || date < plan.startDate) {
    return null
  }

  return planSlotContext(plan, weekIndex, weekday)
}

/** Everything the user has done: finished workouts and results logged by hand. */
export function loadPastPerformance(): PerformanceSource[] {
  return [
    ...loadSessions(),
    ...loadLoggedResults().map((result) => ({
      finishedAt: result.performedAt,
      items: loggedResultItems(result),
    })),
  ]
}

/** Current week's open slots, used to credit an untagged session to a plan. */
export function collectAssignableSlots(
  plans: TrainingPlan[],
  sessions: WorkoutSession[],
  today: string,
): AssignableSlot[] {
  const slots: AssignableSlot[] = []

  for (const plan of plans) {
    const weekIndex = planWeekIndex(plan, today)
    if (weekIndex === null) {
      continue
    }

    for (const slot of planWeek(plan, sessions, today)) {
      if (slot.routineId !== null && (slot.state === 'missed' || slot.state === 'today')) {
        slots.push({ plan, weekIndex, weekday: slot.weekday, routineId: slot.routineId })
      }
    }
  }

  return slots
}

/** Asks before ending a workout with work missing. True when it can be finished. */
export function confirmFinish(
  t: TFunction,
  doneSets: number,
  totalSets: number,
  missingAmraps: number,
): boolean {
  const missing = totalSets - doneSets
  const parts: string[] = []

  if (missingAmraps > 0) {
    parts.push(t('workout.amrapNotRun'))
  }
  if (missing > 0) {
    parts.push(t('workout.finishConfirm', { count: missing, total: totalSets }))
  } else if (missingAmraps > 0) {
    parts.push(t('workout.finishAnyway'))
  }

  return parts.length === 0 || window.confirm(parts.join(' '))
}

/** A rest or a countdown into work is running. */
export function isResting(run: Run, now: number): boolean {
  const phase = runPhase(run, now)
  return phase === 'rest' || phase === 'ready'
}
