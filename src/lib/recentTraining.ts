import { exerciseCatalogById, muscleWork } from '@/data/exercises'
import { daysBetween, localDateKey } from '@/lib/planProgress'
import type { PerformedItem, WorkoutSession } from '@/lib/routines'
import { regionOf, type Region } from '@/lib/sessionFit'

export type TrainedRegion = Exclude<Region, 'core'>

/** Calendar days since the last real work, 0 being today; absent when there is none. */
export type RecentTraining = Partial<Record<TrainedRegion, number>>

/** Interval items carry no catalog id of their own: their block in the prescription does. */
function catalogIdOf(item: PerformedItem, session: WorkoutSession): string | undefined {
  if (item.catalogId) {
    return item.catalogId
  }
  const block = session.prescription.find((candidate) => candidate.id === item.blockId)
  return block?.kind === 'interval' ? block.catalogId : undefined
}

export function recentTraining(sessions: readonly WorkoutSession[], now: Date): RecentTraining {
  const today = localDateKey(now)
  const recent: RecentTraining = {}

  for (const session of sessions) {
    for (const item of session.items) {
      // A set logged with nothing done is not work.
      if (item.actual.value === 0) {
        continue
      }
      const id = catalogIdOf(item, session)
      const exercise = id ? exerciseCatalogById.get(id) : undefined
      const days = daysBetween(localDateKey(new Date(item.completedAt)), today)
      if (!exercise || days < 0) {
        continue
      }

      const region = regionOf(exercise)
      const works = muscleWork(exercise).some(({ level }) => level >= 2)
      if (works && region && region !== 'core') {
        recent[region] = Math.min(days, recent[region] ?? days)
      }
    }
  }

  return recent
}
