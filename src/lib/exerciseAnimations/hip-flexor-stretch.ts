import type { ExerciseAnimation } from '../exerciseAnimation'

export const hipFlexorStretch: ExerciseAnimation = {
  catalogId: 'hip-flexor-stretch',
  frames: 120,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.65],
      lean: [0, 0],
      feet: { L: [-0.15, 0.09], R: [0.35, 0.09] },
      hands: [-0.15, 0.7],
    },
    { t: 0.45, hip: [0.08, 0.62], lean: [5, 0] },
    { t: 0.55, hip: [0.08, 0.62], lean: [5, 0] },
  ],
}
