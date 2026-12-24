import type { ExerciseAnimation } from '../exerciseAnimation'

export const hip9090Switch: ExerciseAnimation = {
  catalogId: 'hip-90-90-switch',
  frames: 96,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.28],
      lean: [8, 0],
      feet: { L: [-0.1, 0.09], R: [0.1, 0.09] },
      hands: [0.14, 0.3],
      // The sides of the feet rest on the floor, toes trailing.
      foot: 170,
    },
    {
      t: 0.2,
      hip: [0.01, 0.3],
      lean: [10, 0],
      feet: { L: [-0.02, 0.22], R: [0.02, 0.22] },
      hands: [0.12, 0.34],
    },
    {
      t: 0.4,
      hip: [0.02, 0.28],
      lean: [8, 0],
      feet: { L: [0.1, 0.09], R: [-0.1, 0.09] },
      hands: [0.14, 0.3],
    },
    {
      t: 0.6,
      hip: [0.02, 0.28],
      lean: [8, 0],
      feet: { L: [0.1, 0.09], R: [-0.1, 0.09] },
    },
  ],
}
