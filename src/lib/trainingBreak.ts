import { daysBetween, localDateKey } from './planProgress'
import type { WorkoutSession } from './routines'

/** This long without a session is a break. */
export const BREAK_DAYS = 28
/** The start stays easier for this long after the first session back. */
const RETURN_DAYS = 14

/**
 * The break the user is coming back from: still on it, or back for two weeks at most. `since` is the
 * day of the last session before it, which tells one break from another. Null when there is none.
 */
export function trainingBreak(
  sessions: readonly WorkoutSession[],
  now: Date,
): { since: string } | null {
  const today = localDateKey(now)
  const days = [...new Set(sessions.map(({ finishedAt }) => localDateKey(new Date(finishedAt))))]
    .map((key) => ({ key, ago: daysBetween(key, today) }))
    .filter(({ ago }) => ago >= 0)
    .sort((a, b) => a.ago - b.ago)

  let back = 0
  for (const { key, ago } of days) {
    if (ago - back >= BREAK_DAYS) {
      return { since: key }
    }
    if (ago > RETURN_DAYS) {
      return null
    }
    back = ago
  }
  return null
}
