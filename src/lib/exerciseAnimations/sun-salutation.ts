import type { ExerciseAnimation } from '../exerciseAnimation'

// The feet stay put; the hands walk out to the plank and back.
export const sunSalutation: ExerciseAnimation = {
  catalogId: 'sun-salutation',
  frames: 288,
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], foot: 0, hands: [-0.12, 1.2] },
    // Reach up.
    { t: 0.08, lean: [-4, -4], hands: [-0.02, 1.9] },
    { t: 0.12 },
    // Fold forward and put the hands down.
    { t: 0.17, hip: [0.05, 0.9], lean: [55, 25], hands: [-0.6, 0.9] },
    { t: 0.23, hip: [0.06, 0.88], lean: [125, 20], hands: [-0.35, 0.06], wrist: 0 },
    { t: 0.27 },
    // Out to the plank.
    {
      t: 0.32,
      hip: [-0.52, 0.82],
      lean: [115, 25],
      hands: [-0.9, 0.06],
      feet: [-0.04, 0.14],
      foot: 35,
    },
    {
      t: 0.39,
      hip: [-0.889, 0.451],
      lean: [71.6, 0],
      hands: [-1.325, 0.06],
      feet: [-0.105, 0.19],
      foot: 70,
    },
    { t: 0.43 },
    // Lower down and lift the chest into a cobra.
    { t: 0.5, hip: [-0.92, 0.17], lean: [88, 0], feet: [-0.105, 0.17], foot: 80 },
    { t: 0.53, feet: [-0.105, 0.17], foot: 125 },
    { t: 0.57, hip: [-0.92, 0.15], lean: [60, -25], feet: [-0.105, 0.06], foot: 160 },
    { t: 0.62 },
    // Tuck the toes again on the way up.
    { t: 0.66, hip: [-0.72, 0.47], lean: [90, -8], feet: [-0.105, 0.19], foot: 90 },
    // Up and back to the downward dog.
    {
      t: 0.7,
      hip: [-0.52, 0.8],
      lean: [123, 8],
      hands: [-1.05, 0.06],
      feet: [-0.1, 0.12],
      foot: 20,
    },
    { t: 0.78 },
    // Back to the fold and stand up.
    {
      t: 0.86,
      hip: [0.06, 0.88],
      lean: [125, 20],
      hands: [-0.35, 0.06],
      feet: [0, 0.09],
      foot: 0,
    },
    { t: 0.93, hip: [0.05, 0.9], lean: [50, 20], hands: [-0.4, 0.75] },
  ],
}
