import type { ExerciseAnimation } from '../exerciseAnimation'

// Seen from the front: bound from one leg to the other. Each landing holds on
// one planted foot with a soft knee and the free leg behind; only the middle
// of the leap is airborne.
export const skaterJump: ExerciseAnimation = {
  catalogId: 'skater-jump',
  frames: 48,
  view: 'front',
  keys: [
    // Landed on the left foot.
    {
      t: 0.0,
      hip: [0, 0.9],
      hipSide: 0.3,
      leanSide: 10,
      frontFeet: { L: [0.45, 0.09], R: [0.05, 0.2] },
      frontHands: { L: [0.1, 0.95], R: [0.0, 0.95] },
    },
    { t: 0.1 },
    // Airborne across.
    {
      t: 0.25,
      hip: [0, 1.0],
      hipSide: 0,
      leanSide: 0,
      frontFeet: { L: [0.1, 0.3], R: [-0.25, 0.38] },
    },
    // Landed on the right foot.
    {
      t: 0.5,
      hip: [0, 0.9],
      hipSide: -0.3,
      leanSide: -10,
      frontFeet: { L: [-0.05, 0.2], R: [-0.45, 0.09] },
      frontHands: { L: [0.0, 0.95], R: [-0.1, 0.95] },
    },
    { t: 0.6 },
    // Airborne back.
    {
      t: 0.75,
      hip: [0, 1.0],
      hipSide: 0,
      leanSide: 0,
      frontFeet: { L: [0.25, 0.38], R: [-0.1, 0.3] },
    },
  ],
}
