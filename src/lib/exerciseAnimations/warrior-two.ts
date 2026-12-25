import type { ExerciseAnimation } from '../exerciseAnimation'

// Seen from the front: the feet stay wide while one knee bends over its ankle.
export const warriorTwo: ExerciseAnimation = {
  catalogId: 'warrior-two',
  frames: 120,
  view: 'front',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.76],
      hipSide: 0,
      lean: [0, 0],
      frontFeet: { L: [0.58, 0.09], R: [-0.58, 0.09] },
      armAngle: 0,
      elbowAngle: 0,
      armAbduct: 90,
    },
    { t: 0.25, hip: [0, 0.56], hipSide: 0.1 },
    { t: 0.75 },
  ],
}
