import type { ExerciseAnimation } from '../exerciseAnimation'

export const dumbbellSnatch: ExerciseAnimation = {
  catalogId: 'dumbbell-snatch',
  frames: 144,
  load: 'dumbbell',
  keys: [
    {
      t: 0.0,
      hip: [0.14, 0.5],
      lean: [65, 20],
      feet: [0, 0.09],
      hands: { L: [0.03, 0.86], R: [-0.2, 0.18] },
    },
    {
      t: 0.2,
      hip: [0.16, 0.52],
      lean: [50, 15],
      hands: { L: [0.03, 0.86], R: [-0.25, 0.55] },
    },
    {
      t: 0.45,
      hip: [0, 0.9],
      lean: [-3, 0],
      hands: { L: [0.03, 0.86], R: [-0.05, 1.82] },
    },
    {
      t: 0.55,
      hip: [0, 0.92],
      lean: [-3, 0],
      hands: { L: [0.03, 0.86], R: [-0.05, 1.82] },
    },
  ],
}
