import type { ExerciseAnimation } from '../exerciseAnimation'

export const worldGreatestStretch: ExerciseAnimation = {
  catalogId: 'world-greatest-stretch',
  frames: 120,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.75],
      lean: [10, 0],
      feet: { L: [-0.3, 0.09], R: [0.3, 0.09] },
      hands: [-0.4, 0.9],
    },
    { t: 0.3, hip: [0, 0.55], lean: [25, 10], hands: [-0.5, 0.1] },
    // Rotate: the supporting hand stays by the front foot while the other arm
    // reaches up and the chest opens.
    { t: 0.5, lean: [15, -8], hands: { L: [-0.45, 0.1], R: [-0.1, 1.5] } },
    { t: 0.62, lean: [15, -8], hands: { L: [-0.45, 0.1], R: [-0.1, 1.5] } },
  ],
}
