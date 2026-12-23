import type { MuscleId } from '@/data/exercises'
import { blockExercises, blockOccurrences } from './blocks'
import { catalogExercise } from './exerciseRef'
import type { Routine } from './routines'

export type MuscleVolume = { muscle: MuscleId; sets: number }

/**
 * Weekly working sets per muscle group: every exercise counts one set per
 * occurrence for its primary muscle. It shows plan balance at a glance.
 */
export function weeklyMuscleVolume(routines: Pick<Routine, 'blocks'>[]): MuscleVolume[] {
  const counts = new Map<MuscleId, number>()

  for (const routine of routines) {
    for (const block of routine.blocks) {
      const occurrences = blockOccurrences(block)
      for (const exercise of blockExercises(block)) {
        const entry = catalogExercise(exercise.ref)
        const primary = entry?.muscles[0]
        if (primary) {
          counts.set(primary, (counts.get(primary) ?? 0) + occurrences)
        }
      }
    }
  }

  return [...counts.entries()]
    .map(([muscle, sets]) => ({ muscle, sets }))
    .sort((a, b) => b.sets - a.sets || a.muscle.localeCompare(b.muscle))
}
