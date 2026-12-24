import type { ExerciseAnimation } from '../exerciseAnimation'

// One stride per side on a treadmill: the foot lands flat under the hip, travels
// back, pushes off the toes and folds up behind while the other one lands.
export const running: ExerciseAnimation = {
  catalogId: 'running',
  frames: 18,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.88],
      lean: [6, 2],
      hands: { L: [0.2, 1.0], R: [-0.22, 1.12] },
      feet: { L: [-0.15, 0.09], R: [0.35, 0.4] },
      foot: { L: 0, R: 60 },
    },
    {
      t: 0.17,
      hip: [0, 0.86],
      feet: { L: [0.08, 0.09], R: [0.08, 0.42] },
      foot: { L: 0, R: 40 },
    },
    // Push off and float.
    {
      t: 0.34,
      hip: [0, 0.91],
      feet: { L: [0.3, 0.15], R: [-0.24, 0.3] },
      foot: { L: 55, R: 0 },
    },
    {
      t: 0.5,
      hip: [0, 0.88],
      hands: { L: [-0.22, 1.12], R: [0.2, 1.0] },
      feet: { L: [0.35, 0.4], R: [-0.15, 0.09] },
      foot: { L: 60, R: 0 },
    },
    {
      t: 0.67,
      hip: [0, 0.86],
      feet: { L: [0.08, 0.42], R: [0.08, 0.09] },
      foot: { L: 40, R: 0 },
    },
    {
      t: 0.84,
      hip: [0, 0.91],
      feet: { L: [-0.24, 0.3], R: [0.3, 0.15] },
      foot: { L: 0, R: 55 },
    },
  ],
}
