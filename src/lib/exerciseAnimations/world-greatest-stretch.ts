import type { ExerciseAnimation } from '../exerciseAnimation'

export const worldGreatestStretch: ExerciseAnimation = {
  catalogId: 'world-greatest-stretch',
  frames: 150,
  keys: [
    // Standing tall; the loop starts and ends here.
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.02, 0.86] },
    // Step one foot forward, then the other back, into a lunge.
    {
      t: 0.07,
      hip: [0, 0.89],
      lean: [3, 0],
      feet: { L: [-0.16, 0.18], R: [0, 0.09] },
      hands: [-0.1, 0.87],
    },
    { t: 0.13, hip: [0, 0.85], lean: [5, 0], feet: { L: [-0.3, 0.09], R: [0, 0.09] } },
    { t: 0.18, foot: { L: 0, R: 40 }, hip: [0, 0.82], feet: { L: [-0.3, 0.09], R: [0.16, 0.2] } },
    {
      t: 0.23,
      foot: { L: 0, R: 70 },
      hip: [0, 0.75],
      lean: [10, 0],
      feet: { L: [-0.3, 0.09], R: [0.3, 0.19] },
      hands: [-0.4, 0.9],
    },
    // Lunge down and fold the torso over the front leg so both hands reach
    // the floor.
    { t: 0.38, hip: [0, 0.5], lean: [72, 12], hands: [-0.4, 0.08] },
    // Rotate: the supporting hand stays by the front foot while the other arm
    // reaches up and the chest opens.
    {
      t: 0.52,
      hip: [0, 0.53],
      lean: [68, 8],
      twist: -30,
      hands: { L: [-0.45, 0.1], R: [-0.3, 1.2] },
    },
    { t: 0.62, hip: [0, 0.53] },
    // Come up out of the lunge and step the feet back together.
    { t: 0.76, hip: [0, 0.75], lean: [10, 0], twist: 0, hands: [-0.35, 0.9] },
    {
      t: 0.82,
      foot: { L: 0, R: 40 },
      hip: [0, 0.82],
      lean: [5, 0],
      feet: { L: [-0.3, 0.09], R: [0.16, 0.2] },
      hands: [-0.15, 0.88],
    },
    {
      t: 0.88,
      foot: { L: 0, R: 0 },
      hip: [0, 0.85],
      feet: { L: [-0.3, 0.09], R: [0, 0.09] },
      hands: [-0.1, 0.87],
    },
    { t: 0.94, hip: [0, 0.89], lean: [3, 0], feet: { L: [-0.16, 0.18], R: [0, 0.09] } },
  ],
}
