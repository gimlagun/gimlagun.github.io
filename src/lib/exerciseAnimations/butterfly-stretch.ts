import type { ExerciseAnimation } from '../exerciseAnimation'

export const butterflyStretch: ExerciseAnimation = {
  catalogId: 'butterfly-stretch',
  frames: 96,
  view: 'front',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.18],
      lean: [10, 0],
      feet: [0.3, 0.07],
      hands: [0.12, 0.3],
      legAbduct: { L: 75, R: -75 },
    },
    { t: 0.45, hip: [0, 0.16], lean: [20, 0], hands: [0.16, 0.2], legAbduct: { L: 90, R: -90 } },
    {
      t: 0.55,
      hip: [0, 0.16],
      lean: [20, 0],
      hands: [0.16, 0.2],
      legAbduct: { L: 90, R: -90 },
    },
  ],
}
