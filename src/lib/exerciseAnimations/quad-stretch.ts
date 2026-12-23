import type { ExerciseAnimation } from '../exerciseAnimation'

export const quadStretch: ExerciseAnimation = {
  catalogId: 'quad-stretch',
  frames: 96,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: { L: [0, 0.09], R: [0.08, 0.82] },
      hands: { L: [0.02, 0.86], R: [0.06, 0.84] },
      foot: 'follow',
    },
    {
      t: 0.4,
      hip: [-0.02, 0.9],
      lean: [-2, 0],
      feet: { L: [0, 0.09], R: [0.06, 0.86] },
      hands: { L: [0.02, 0.86], R: [0.06, 0.85] },
    },
    {
      t: 0.55,
      hip: [-0.02, 0.9],
      lean: [-2, 0],
      feet: { L: [0, 0.09], R: [0.06, 0.86] },
      hands: { L: [0.02, 0.86], R: [0.06, 0.85] },
    },
  ],
}
