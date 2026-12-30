import { muscleWork, type CatalogExercise, type MuscleId, type MuscleLevel } from '@/data/exercises'
import { countedSets } from './blockHelpers'
import { catalogExercise } from './exerciseRef'
import type { Routine } from './routines'

export type MuscleVolume = { muscle: MuscleId; sets: number }

/** What one set counts for a muscle: light work and stretches don't add up to training. */
const SETS_PER_LEVEL: Record<MuscleLevel, number> = { 0: 0, 1: 0, 2: 0.5, 3: 1, 4: 1 }

/** Adds up the sets of some exercises for each muscle they train, the most trained first. */
export function muscleVolume(
  work: Iterable<{ entry: CatalogExercise | undefined; sets: number }>,
): MuscleVolume[] {
  const counts = new Map<MuscleId, number>()

  for (const { entry, sets: done } of work) {
    // A cardio interval is not comparable to a strength set.
    if (!entry || entry.pattern === 'cardio') {
      continue
    }
    for (const { muscle, level } of muscleWork(entry)) {
      const sets = done * SETS_PER_LEVEL[level]
      if (sets > 0) {
        counts.set(muscle, (counts.get(muscle) ?? 0) + sets)
      }
    }
  }

  return [...counts.entries()]
    .map(([muscle, sets]) => ({ muscle, sets }))
    .sort((a, b) => b.sets - a.sets || a.muscle.localeCompare(b.muscle))
}

/**
 * Weekly working sets per muscle group: every set of an exercise (`countedSets`) counts
 * a full or half set for each muscle it trains. It shows plan balance at a
 * glance. Routines that take turns are each done `timesPerWeek / routines` times a week.
 */
export function weeklyMuscleVolume(
  routines: Pick<Routine, 'blocks'>[],
  timesPerWeek = routines.length,
): MuscleVolume[] {
  const share = routines.length > 0 ? timesPerWeek / routines.length : 1

  return muscleVolume(
    routines.flatMap(({ blocks }) =>
      blocks.flatMap((block) =>
        block.exercises.map((exercise) => ({
          entry: catalogExercise(exercise.ref),
          sets: countedSets(block, exercise),
        })),
      ),
    ),
  ).map(({ muscle, sets }) => ({ muscle, sets: Math.round(sets * share * 2) / 2 }))
}
