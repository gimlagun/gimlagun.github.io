import type { ExerciseAnimation } from '../exerciseAnimation'

export const hipCircles: ExerciseAnimation = {
  catalogId: 'hip-circles',
  frames: 84,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: [0, 0.09],
      hands: { L: [0.06, 0.99], R: [0.06, 0.99] },
    },
    { t: 0.125, hip: [0.1, 0.9], lean: [3, 0] },
    { t: 0.25, hip: [0.14, 0.86], lean: [6, 0] },
    { t: 0.375, hip: [0.1, 0.82], lean: [3, 0] },
    { t: 0.5, hip: [0, 0.8], lean: [0, 0] },
    { t: 0.625, hip: [-0.1, 0.82], lean: [3, 0] },
    { t: 0.75, hip: [-0.14, 0.86], lean: [6, 0] },
    { t: 0.875, hip: [-0.1, 0.9], lean: [3, 0] },
  ],
}
