import type { ExerciseAnimation } from '../exerciseAnimation'

export const pistolSquat: ExerciseAnimation = {
  catalogId: 'pistol-squat',
  frames: 72,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: { L: [0, 0.09], R: [0.02, 0.09] },
      hands: [0.02, 0.86],
    },
    {
      t: 0.45,
      hip: [0.08, 0.36],
      lean: [14, 6],
      feet: { L: [0, 0.09], R: [-0.72, 0.42] },
      hands: [-0.3, 0.88],
    },
    {
      t: 0.55,
      hip: [0.08, 0.36],
      lean: [14, 6],
      feet: { L: [0, 0.09], R: [-0.72, 0.42] },
      hands: [-0.3, 0.88],
    },
  ],
}
