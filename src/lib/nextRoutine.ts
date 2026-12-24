import { localDateKey } from './planProgress'
import type { Routine, WorkoutSession } from './routines'

export type NextRoutine = {
  routine: Routine
  /** When it was last finished, or null when it never was. */
  lastFinishedAt: string | null
}

/**
 * What to train next without a plan: a routine saved since the last workout, because the user
 * just chose it; otherwise the one done longest ago, so routines take turns.
 */
export function nextRoutine(
  routines: readonly Routine[],
  sessions: readonly WorkoutSession[],
): NextRoutine | null {
  const lastById = new Map<string, string>()
  let lastWorkout = ''
  for (const { routineId, finishedAt } of sessions) {
    if (finishedAt > (lastById.get(routineId) ?? '')) {
      lastById.set(routineId, finishedAt)
    }
    if (finishedAt > lastWorkout) {
      lastWorkout = finishedAt
    }
  }

  const never = routines
    .filter((routine) => !lastById.has(routine.id))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const done = routines
    .flatMap((routine) => {
      const lastFinishedAt = lastById.get(routine.id)
      return lastFinishedAt === undefined ? [] : [{ routine, lastFinishedAt }]
    })
    .sort((a, b) => a.lastFinishedAt.localeCompare(b.lastFinishedAt))

  const newest = never[0]
  if (newest && (done.length === 0 || newest.createdAt > lastWorkout)) {
    return { routine: newest, lastFinishedAt: null }
  }

  return done[0] ?? null
}

/** The latest workout finished today, or undefined. */
export function sessionFinishedToday(
  sessions: readonly WorkoutSession[],
  today: string,
): WorkoutSession | undefined {
  return sessions
    .filter((session) => localDateKey(new Date(session.finishedAt)) === today)
    .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))[0]
}
