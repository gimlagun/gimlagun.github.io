import type { ExerciseAnimation } from '../exerciseAnimation'

export const backSquat: ExerciseAnimation = {
  catalogId: 'back-squat',
  frames: 72,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      feet: [0, 0.09],
      lean: [0, 0],
      hands: [0.05, 1.34],
      bar: [0.05, 1.34],
    },
    { t: 0.45, hip: [0.22, 0.48], lean: [20, 10], hands: [0.0, 0.95], bar: [0.0, 0.95] },
    { t: 0.55, hip: [0.22, 0.48], lean: [20, 10], hands: [0.0, 0.95], bar: [0.0, 0.95] },
  ],
}
