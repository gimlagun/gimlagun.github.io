import type { ExerciseAnimation } from '../exerciseAnimation'

export const neckIsometric: ExerciseAnimation = {
  catalogId: 'neck-isometric',
  frames: 144,
  keys: [
    // Palm on the forehead: head and hand push, nothing moves.
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: [0, 0.09],
      hands: { L: [-0.13, 1.47], R: [-0.02, 0.86] },
      wrist: { L: -90, R: 'follow' },
    },
    { t: 0.1, lean: [1, 1] },
    { t: 0.38 },
    // The hand travels over to the back of the head.
    { t: 0.46, lean: [0, 0], hands: { L: [-0.2, 1.66], R: [-0.02, 0.86] } },
    { t: 0.54, hands: { L: [0.13, 1.5], R: [-0.02, 0.86] } },
    { t: 0.62, lean: [-1, -1] },
    { t: 0.88 },
    { t: 0.94, lean: [0, 0], hands: { L: [-0.2, 1.66], R: [-0.02, 0.86] } },
  ],
}
