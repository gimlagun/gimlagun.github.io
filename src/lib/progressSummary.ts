import { exerciseCatalogById } from '@/data/exercises'
import { countedSets } from './blockHelpers'
import { exerciseCatalogId } from './exerciseRef'
import { summarizeSessions } from './history'
import { recentRecords, type RecentRecord } from './improvements'
import { loggedResultItems, type LoggedResult } from './loggedResults'
import { addDays, isoWeekday, localDateKey } from './planProgress'
import { muscleVolume, type MuscleVolume } from './planVolume'
import { exerciseKey } from './progression'
import type { PerformedItem, WorkoutSession } from './routines'

export type ProgressSummary = {
  /** Finished since Monday. */
  workouts: number
  totalSeconds: number
  /** Sets done since Monday, with the results logged by hand. */
  volume: MuscleVolume[]
  records: RecentRecord[]
}

const RECENT_DAYS = 30
const MAX_RECORDS = 3

type DoneSets = { key: string; blockId: string; sets: number }

/** Sets done of each exercise in each block. The two sides of a set count once. */
function doneSets(items: readonly PerformedItem[]): DoneSets[] {
  const groups = new Map<string, { key: string; blockId: string; sides: Map<string, number> }>()
  for (const item of items) {
    if (item.actual.value === 0) {
      continue
    }
    const key = exerciseKey(item)
    const id = JSON.stringify([item.blockId, key])
    const group = groups.get(id) ?? { key, blockId: item.blockId, sides: new Map() }
    const side = item.side ?? ''
    group.sides.set(side, (group.sides.get(side) ?? 0) + 1)
    groups.set(id, group)
  }

  return [...groups.values()].map(({ key, blockId, sides }) => ({
    key,
    blockId,
    sets: Math.max(...sides.values()),
  }))
}

/** The same count as in a plan (`countedSets`), but never more than what was done. */
function sessionSets({ items, prescription }: WorkoutSession): DoneSets[] {
  return doneSets(items).map((done) => {
    const block = prescription.find(({ id }) => id === done.blockId)
    const planned = block?.exercises.filter(({ ref }) => exerciseCatalogId(ref) === done.key) ?? []
    if (!block || planned.length === 0) {
      return done
    }
    const counted = planned.reduce((sum, exercise) => sum + countedSets(block, exercise), 0)
    return { ...done, sets: Math.min(done.sets, counted) }
  })
}

/** What the top of Progress says, or null when there is nothing to say. `today` is a date key. */
export function progressSummary(
  sessions: readonly WorkoutSession[],
  loggedResults: readonly LoggedResult[],
  today: string,
): ProgressSummary | null {
  const monday = addDays(today, 1 - isoWeekday(today))
  const nextMonday = addDays(monday, 7)
  const isThisWeek = (instant: string) => {
    const day = localDateKey(new Date(instant))
    return day >= monday && day < nextMonday
  }

  const week = sessions.filter(({ finishedAt }) => isThisWeek(finishedAt))
  const logged = loggedResults.filter(({ performedAt }) => isThisWeek(performedAt))
  const volume = muscleVolume(
    [
      ...week.flatMap(sessionSets),
      ...logged.flatMap((result) => doneSets(loggedResultItems(result))),
    ].map(({ key, sets }) => ({ entry: exerciseCatalogById.get(key), sets })),
  )

  const records = recentRecords(
    [
      ...sessions,
      // Written down by the user, so their numbers are as good as confirmed ones.
      ...loggedResults.map((result) => ({
        finishedAt: result.performedAt,
        items: loggedResultItems(result).map((item) => ({ ...item, confirmed: true })),
      })),
    ],
    new Date(`${addDays(today, -RECENT_DAYS)}T00:00:00`),
  ).slice(0, MAX_RECORDS)

  const { workouts, totalSeconds } = summarizeSessions(week)
  return workouts > 0 || volume.length > 0 || records.length > 0
    ? { workouts, totalSeconds, volume, records }
    : null
}
