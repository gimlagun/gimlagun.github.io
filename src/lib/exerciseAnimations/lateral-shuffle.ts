import type { ExerciseAnimation } from '../exerciseAnimation'

// Seen from the front: quick side steps with the hips low. The feet close in
// but never touch or cross.
export const lateralShuffle: ExerciseAnimation = {
  catalogId: 'lateral-shuffle',
  frames: 64,
  view: 'front',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.82],
      lean: [10, 2],
      hipSide: -0.3,
      frontFeet: { L: [-0.02, 0.09], R: [-0.58, 0.09] },
      frontHands: { L: [0.12, 1.1], R: [-0.72, 1.1] },
    },
    // Push off the right foot, the left one leads.
    {
      t: 0.12,
      hip: [0, 0.85],
      hipSide: -0.06,
      frontFeet: { L: [0.24, 0.14], R: [-0.4, 0.11] },
      frontHands: { L: [0.36, 1.1], R: [-0.48, 1.1] },
    },
    {
      t: 0.22,
      hip: [0, 0.83],
      hipSide: 0.08,
      frontFeet: { L: [0.36, 0.09], R: [-0.08, 0.13] },
      frontHands: { L: [0.5, 1.1], R: [-0.34, 1.1] },
    },
    {
      t: 0.38,
      hip: [0, 0.82],
      hipSide: 0.3,
      frontFeet: { L: [0.58, 0.09], R: [0.02, 0.09] },
      frontHands: { L: [0.72, 1.1], R: [-0.12, 1.1] },
    },
    // Stop on the outside foot and go back.
    { t: 0.5 },
    {
      t: 0.62,
      hip: [0, 0.85],
      hipSide: 0.06,
      frontFeet: { L: [0.4, 0.11], R: [-0.24, 0.14] },
      frontHands: { L: [0.48, 1.1], R: [-0.36, 1.1] },
    },
    {
      t: 0.72,
      hip: [0, 0.83],
      hipSide: -0.08,
      frontFeet: { L: [0.08, 0.13], R: [-0.36, 0.09] },
      frontHands: { L: [0.34, 1.1], R: [-0.5, 1.1] },
    },
    {
      t: 0.88,
      hip: [0, 0.82],
      hipSide: -0.3,
      frontFeet: { L: [-0.02, 0.09], R: [-0.58, 0.09] },
      frontHands: { L: [0.12, 1.1], R: [-0.72, 1.1] },
    },
  ],
}
