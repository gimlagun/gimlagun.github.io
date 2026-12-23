import type { ExerciseAnimation } from '../exerciseAnimation'

export const jumpLunge: ExerciseAnimation = {
  catalogId: 'jump-lunge',
  frames: 72,
  keys: [
    // One lunge, a jump switching legs in the air, then the other lunge.
    {
      t: 0,
      hip: [0.1, 0.54],
      lean: [9, 3],
      feet: { L: [-0.28, 0.09], R: [0.32, 0.09] },
      hands: [0.02, 0.55],
    },
    {
      t: 0.15,
      hip: [0.05, 0.72],
      feet: { L: [-0.15, 0.18], R: [0.2, 0.18] },
      hands: [-0.1, 0.8],
    },
    {
      t: 0.3,
      hip: [0.02, 0.8],
      feet: { L: [0.15, 0.28], R: [-0.15, 0.28] },
      hands: [-0.35, 1.15],
    },
    {
      t: 0.45,
      hip: [0.1, 0.54],
      feet: { L: [0.32, 0.09], R: [-0.28, 0.09] },
      hands: [0.02, 0.55],
    },
    {
      t: 0.6,
      hip: [0.05, 0.72],
      feet: { L: [0.2, 0.18], R: [-0.15, 0.18] },
      hands: [-0.1, 0.8],
    },
    {
      t: 0.75,
      hip: [0.02, 0.8],
      feet: { L: [-0.15, 0.28], R: [0.15, 0.28] },
      hands: [-0.35, 1.15],
    },
    {
      t: 0.9,
      hip: [0.1, 0.54],
      feet: { L: [-0.28, 0.09], R: [0.32, 0.09] },
      hands: [0.02, 0.55],
    },
  ],
}
