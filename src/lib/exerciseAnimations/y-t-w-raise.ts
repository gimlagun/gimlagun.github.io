import type { ExerciseAnimation } from '../exerciseAnimation'

// Seen from above, lying face down with the head to the left: the arms move
// through a Y, a T and a W. From the side the T and the W can't be told apart.
export const yTWRaise: ExerciseAnimation = {
  catalogId: 'y-t-w-raise',
  frames: 144,
  view: 'top',
  load: 'dumbbell-end',
  keys: [
    // Y
    {
      t: 0.0,
      hip: [0, 0.8],
      lean: [90, 0],
      armAngle: { L: 225, R: -45 },
      elbowAngle: 0,
      thighAngle: 90,
      foot: 180,
    },
    { t: 0.2 },
    // T
    { t: 0.33, armAngle: { L: 180, R: 0 } },
    { t: 0.53 },
    // W
    { t: 0.66, armAngle: { L: 135, R: 45 }, elbowAngle: { L: 90, R: -90 } },
    { t: 0.86 },
  ],
}
