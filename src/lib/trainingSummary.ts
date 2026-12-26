import { bestWeight, exerciseKey, isAssistedKey } from './progression'
import type { Metric, PerformedItem, WorkoutSession } from './routines'

const WEEKS = 8
const MAX_EXERCISES = 20
const MAX_FAVORITES = 20

const UNITS: Record<Metric, string> = { reps: 'reps', time: 's', distance: 'm', calories: 'kcal' }

/** An exercise as the prompt's catalog names it: the id, or the user's own name for it. */
const promptName = (key: string) => key.replace(/^name:/, '')

/** The set that says most about the level: the best weight, then the best value. */
function bestSet(items: PerformedItem[], assisted: boolean): string | null {
  const done = items.filter((item) => item.actual.value !== null)
  const weight = bestWeight(
    done.flatMap(({ actual }) => (actual.weightKg === null ? [] : [actual.weightKg])),
    assisted,
  )
  const top = done
    .filter(({ actual }) => weight === null || actual.weightKg === weight)
    .sort((a, b) => (b.actual.value ?? 0) - (a.actual.value ?? 0))[0]
  if (!top) {
    return null
  }

  const load = weight ? ` with ${weight} kg${assisted ? ' of assistance' : ''}` : ''
  return `${top.actual.value} ${UNITS[top.target.metric]}${load}`
}

/**
 * What the user has been doing, for a prompt they chose to add it to: how often they train, the
 * exercises they repeat most with the best set of the last time, and their favorites. Always
 * English, like the prompt. Null when there is nothing to tell.
 */
export function buildTrainingSummary(
  sessions: readonly WorkoutSession[],
  favoriteKeys: readonly string[],
  now: Date,
): string | null {
  const since = new Date(now.getTime() - WEEKS * 7 * 24 * 60 * 60 * 1000).toISOString()
  const recent = sessions
    .filter((session) => session.finishedAt >= since)
    .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt))

  const lastTime = new Map<string, { times: number; items: PerformedItem[] }>()
  for (const session of recent) {
    for (const key of new Set(session.items.map(exerciseKey))) {
      const seen = lastTime.get(key)
      lastTime.set(key, {
        times: (seen?.times ?? 0) + 1,
        items: seen?.items ?? session.items.filter((item) => exerciseKey(item) === key),
      })
    }
  }

  const exercises = [...lastTime]
    .sort(([, a], [, b]) => b.times - a.times)
    .slice(0, MAX_EXERCISES)
    .flatMap(([key, { items }]) => {
      const best = bestSet(items, isAssistedKey(key))
      return best ? [`  - ${promptName(key)}: ${best}`] : []
    })

  const lines = [
    ...(recent.length > 0 ? [`- Workouts in the last ${WEEKS} weeks: ${recent.length}`] : []),
    ...(exercises.length > 0 ? ['- Best set of the last time, by exercise:', ...exercises] : []),
    ...(favoriteKeys.length > 0
      ? [`- Favorite exercises: ${favoriteKeys.slice(0, MAX_FAVORITES).map(promptName).join(', ')}`]
      : []),
  ]

  return lines.length > 0 ? lines.join('\n') : null
}
