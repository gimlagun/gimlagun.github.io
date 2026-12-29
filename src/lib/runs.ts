import type { SportId } from '@/data/exercises'
import { targetSeconds } from './timeAmounts'
import { amountTop } from './blockHelpers'
import { daysBetween, localDateKey } from './planProgress'
import type { WorkoutSession } from './routines'

const RUNNING = 'running'

/** Runs older than this say little about what the legs are ready for. */
const HISTORY_DAYS = 30

/** Up to this, a run is short enough for anyone the app offers running to. */
export const FIRST_RUN_SECONDS = 30 * 60
/** The same for who says that they run: the app does not see the runs outside it. */
export const RUNNER_SECONDS = 45 * 60

/** Over 10% more than the longest run of a month went with more injuries: docs/routine-criteria.md. */
const LONGER_SHARE = 1.1

export function isRun(catalogId: string | null | undefined): boolean {
  return catalogId === RUNNING
}

/** The most running of one session in the last 30 days, in seconds; 0 when there was none. */
export function longestRunSeconds(sessions: readonly WorkoutSession[], now: Date): number {
  const today = localDateKey(now)
  return Math.max(
    0,
    ...sessions.map((session) => {
      const days = daysBetween(localDateKey(new Date(session.finishedAt)), today)
      if (days < 0 || days > HISTORY_DAYS) {
        return 0
      }
      return session.items
        .filter((item) => isRun(item.catalogId))
        .reduce(
          (sum, { actual, target }) =>
            sum +
            (actual.value === 0
              ? 0
              : (actual.durationSeconds ??
                targetSeconds({
                  metric: target.metric,
                  value: actual.value ?? amountTop(target.value) ?? 0,
                }))),
          0,
        )
    }),
  )
}

/** The longest run to suggest, in whole minutes, as seconds. */
export function runLimitSeconds(longest: number, sports: readonly SportId[]): number {
  const start = sports.includes(RUNNING) ? RUNNER_SECONDS : FIRST_RUN_SECONDS
  // Rounded first: 1800 * 1.1 is a little more than 1980.
  return Math.max(start, Math.floor(Math.round(longest * LONGER_SHARE) / 60) * 60)
}
