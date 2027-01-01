import type { TFunction } from 'i18next'
import { loadLoggedResults, loggedResultItems } from '@/lib/loggedResults'
import { loadSessions } from '@/lib/routines'
import type { WorkoutSession } from '@/lib/routines'
import type { Run } from '@/lib/runState'
import { runPhase } from '@/lib/runTimeline'
import type { PerformanceSource } from '@/lib/history'

/** What the summary needs once the workout is over: the session and the workout it came from. */
export type FinishedWorkout = {
  session: WorkoutSession
  /** Frozen at the moment of finishing: the time on the summary does not count. */
  workout: Run
  wasPaused: boolean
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

/** What to ask before ending a workout with work missing. Null when it can be finished. */
export function finishQuestion(
  t: TFunction,
  doneSets: number,
  totalSets: number,
  missingAmraps: number,
): string | null {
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

  return parts.length === 0 ? null : parts.join(' ')
}

/** A rest or a countdown into work is running. */
export function isResting(run: Run, now: number): boolean {
  const phase = runPhase(run, now)
  return phase === 'rest' || phase === 'ready'
}
