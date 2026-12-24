import type { ExerciseAnimation } from '../exerciseAnimation'

export const rowingIntervals: ExerciseAnimation = {
  catalogId: 'rowing-intervals',
  frames: 32,
  props: [{ kind: 'rower' }],
  keys: [
    // Catch: knees folded, body forward, arms long over the shins.
    {
      t: 0.0,
      hip: [0.12, 0.43],
      lean: [30, 0],
      feet: [-0.3, 0.25],
      foot: -55,
      hands: [-0.55, 0.62],
    },
    // The drive starts with the legs while the arms stay long.
    { t: 0.14, hip: [0.3, 0.43], lean: [28, 0], hands: [-0.44, 0.64] },
    { t: 0.24, hip: [0.47, 0.43], lean: [22, 0], hands: [-0.28, 0.68] },
    // Then the torso swings back and the arms pull the handle to the ribs.
    { t: 0.32, hip: [0.5, 0.43], lean: [0, 5], hands: [-0.02, 0.72] },
    { t: 0.4, hip: [0.5, 0.43], lean: [-20, 5], hands: [0.42, 0.76] },
    // Recovery: arms away, then the body, then the knees fold.
    { t: 0.55, hip: [0.48, 0.43], lean: [-12, 5], hands: [0.1, 0.68] },
    { t: 0.7, hip: [0.4, 0.43], lean: [12, 0], hands: [-0.15, 0.62] },
    { t: 0.85, hip: [0.24, 0.43], lean: [26, 0], hands: [-0.38, 0.6] },
  ],
}
