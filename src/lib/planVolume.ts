import { muscleWork, type MuscleId, type MuscleLevel } from '@/data/exercises'
import { blockExercises, blockOccurrences } from './blocks'
import { catalogExercise } from './exerciseRef'
import type { Routine } from './routines'

export type MuscleVolume = { muscle: MuscleId; sets: number }

/** What one set counts for a muscle: light work and stretches don't add up to training. */
const SETS_PER_LEVEL: Record<MuscleLevel, number> = { 0: 0, 1: 0, 2: 0.5, 3: 1, 4: 1 }

/**
 * Weekly working sets per muscle group: every occurrence of an exercise counts
 * a full or half set for each muscle it trains. It shows plan balance at a
 * glance.
 */
export function weeklyMuscleVolume(routines: Pick<Routine, 'blocks'>[]): MuscleVolume[] {
  const counts = new Map<MuscleId, number>()

  for (const routine of routines) {
    for (const block of routine.blocks) {
      const occurrences = blockOccurrences(block)
      for (const exercise of blockExercises(block)) {
        const entry = catalogExercise(exercise.ref)
        // A cardio interval is not comparable to a strength set.
        if (!entry || entry.pattern === 'cardio') {
          continue
        }
        for (const { muscle, level } of muscleWork(entry)) {
          const sets = occurrences * SETS_PER_LEVEL[level]
          if (sets > 0) {
            counts.set(muscle, (counts.get(muscle) ?? 0) + sets)
          }
        }
      }
    }
  }

  return [...counts.entries()]
    .map(([muscle, sets]) => ({ muscle, sets }))
    .sort((a, b) => b.sets - a.sets || a.muscle.localeCompare(b.muscle))
}
