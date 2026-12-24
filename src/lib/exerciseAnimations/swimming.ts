import type { ExerciseAnimation } from '../exerciseAnimation'

export const swimming: ExerciseAnimation = {
  catalogId: 'swimming',
  frames: 72,
  view: 'top',
  keys: [
    // Front crawl seen from above: one arm reaches ahead while the other pulls
    // back to the hip, and the legs keep a narrow kick.
    {
      t: 0.0,
      hip: [0, 0.8],
      lean: [90, 0],
      armAngle: { L: 268, R: 80 },
      elbowAngle: { L: 0, R: 0 },
      feet: { L: [0.81, 0.87], R: [0.81, 0.73] },
      foot: 180,
    },
    {
      t: 0.25,
      armAngle: { L: 180, R: 0 },
      elbowAngle: -60,
      feet: { L: [0.81, 0.83], R: [0.81, 0.77] },
    },
    {
      t: 0.5,
      armAngle: { L: 100, R: -88 },
      elbowAngle: 0,
      feet: { L: [0.81, 0.87], R: [0.81, 0.73] },
    },
    {
      t: 0.75,
      armAngle: { L: 180, R: 0 },
      elbowAngle: 60,
      feet: { L: [0.81, 0.83], R: [0.81, 0.77] },
    },
  ],
}
