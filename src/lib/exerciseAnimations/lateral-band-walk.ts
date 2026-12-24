import type { ExerciseAnimation } from '../exerciseAnimation'

export const lateralBandWalk: ExerciseAnimation = {
  catalogId: 'lateral-band-walk',
  frames: 96,
  view: 'front',
  props: [{ kind: 'legBand' }],
  keys: [
    // Quarter squat with the band taut: the feet never come together.
    {
      t: 0.0,
      hip: [0, 0.85],
      lean: [14, 4],
      armAngle: 0,
      elbowAngle: 0,
      armAbduct: 14,
      hipSide: -0.12,
      frontFeet: { L: [0.06, 0.09], R: [-0.3, 0.09] },
    },
    // The left foot steps out to the side, then the right one follows.
    {
      t: 0.12,
      hipSide: -0.05,
      frontFeet: { L: [0.2, 0.15], R: [-0.3, 0.09] },
    },
    {
      t: 0.24,
      hipSide: 0.03,
      frontFeet: { L: [0.32, 0.09], R: [-0.3, 0.09] },
    },
    {
      t: 0.36,
      hipSide: 0.1,
      frontFeet: { L: [0.32, 0.09], R: [-0.16, 0.15] },
    },
    {
      t: 0.48,
      hipSide: 0.14,
      frontFeet: { L: [0.32, 0.09], R: [-0.04, 0.09] },
    },
    // Back the other way, the right foot leading.
    {
      t: 0.62,
      hipSide: 0.07,
      frontFeet: { L: [0.32, 0.09], R: [-0.18, 0.15] },
    },
    {
      t: 0.74,
      hipSide: 0,
      frontFeet: { L: [0.32, 0.09], R: [-0.3, 0.09] },
    },
    {
      t: 0.87,
      hipSide: -0.08,
      frontFeet: { L: [0.18, 0.15], R: [-0.3, 0.09] },
    },
  ],
}
