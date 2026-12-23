import type { ExerciseAnimation } from '../exerciseAnimation'

export const pigeonStretch: ExerciseAnimation = {
  catalogId: 'pigeon-stretch',
  frames: 120,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.3],
      lean: [30, 10],
      feet: { L: [-0.3, 0.09], R: [0.55, 0.09] },
      hands: [-0.25, 0.35],
      foot: 'follow',
      wrist: 0,
    },
    { t: 0.45, hip: [-0.02, 0.24], lean: [50, 10], hands: [-0.45, 0.15] },
    { t: 0.6, hip: [-0.02, 0.24], lean: [50, 10], hands: [-0.45, 0.15] },
  ],
}
