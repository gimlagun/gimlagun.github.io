import type { ExerciseAnimation } from '../exerciseAnimation'

export const singleLegRomanianDeadlift: ExerciseAnimation = {
  catalogId: 'single-leg-romanian-deadlift',
  frames: 72,
  load: 'dumbbell-end',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: { L: [0, 0.09], R: [0.03, 0.09] },
      hands: { L: [0.02, 0.86], R: [0.02, 0.86] },
    },
    {
      t: 0.45,
      hip: [0.22, 0.86],
      lean: [65, 20],
      feet: { L: [0, 0.09], R: [0.82, 0.35] },
      hands: { L: [-0.1, 0.45], R: [-0.1, 0.45] },
    },
    {
      t: 0.55,
      hip: [0.22, 0.86],
      lean: [65, 20],
      feet: { L: [0, 0.09], R: [0.82, 0.35] },
      hands: { L: [-0.1, 0.45], R: [-0.1, 0.45] },
    },
  ],
}
