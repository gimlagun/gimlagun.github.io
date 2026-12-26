import type { ExerciseAnimation } from '../exerciseAnimation'

export const neckStretch: ExerciseAnimation = {
  catalogId: 'neck-stretch',
  frames: 240,
  view: 'front',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: [0, 0.09],
      hands: { L: [-0.02, 1.7], R: [0.02, 0.86] },
      armAbduct: { L: 35, R: 0 },
    },
    { t: 0.3, leanSide: 18 },
    { t: 0.5, leanSide: 18 },
    { t: 0.7, leanSide: 0 },
    { t: 0.85, leanSide: -18 },
  ],
}
