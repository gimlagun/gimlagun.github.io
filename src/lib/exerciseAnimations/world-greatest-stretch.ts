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
    // Lunge down and fold the torso over the front leg so both hands reach
    // the floor.
    { t: 0.3, hip: [0, 0.5], lean: [72, 12], hands: [-0.4, 0.08] },
    // Rotate: the supporting hand stays by the front foot while the other arm
    // reaches up and the chest opens.
    {
      t: 0.5,
      hip: [0, 0.53],
      lean: [68, 8],
      twist: -30,
      hands: { L: [-0.45, 0.1], R: [-0.3, 1.2] },
    },
    {
      t: 0.62,
      hip: [0, 0.53],
      lean: [68, 8],
      twist: -30,
      hands: { L: [-0.45, 0.1], R: [-0.3, 1.2] },
    },
    // Rise back to the standing stretch.
    { t: 0.8, hip: [0, 0.68], lean: [30, 5], twist: -10, hands: [-0.3, 0.8] },
  ],
}
