import type { ExerciseAnimation } from '../exerciseAnimation'

export const butterflyStretch: ExerciseAnimation = {
  catalogId: 'butterfly-stretch',
  frames: 96,
  view: 'front',
  limbsInFront: true,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.18],
      lean: [10, 0],
      feet: [0.3, 0.07],
      // Soles together in front of the groin, knees falling out to the sides.
      frontFeet: { L: [0.075, 0.07], R: [-0.075, 0.07] },
      hands: [0.12, 0.3],
      // Arms angled in toward the feet.
      armAbduct: { L: -12, R: -12 },
    },
    { t: 0.45, hip: [0, 0.16], lean: [20, 0], hands: [0.16, 0.2] },
    {
      t: 0.55,
      hip: [0, 0.16],
      lean: [20, 0],
      hands: [0.16, 0.2],
    },
  ],
}
