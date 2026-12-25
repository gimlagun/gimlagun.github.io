import type { ExerciseAnimation } from '../exerciseAnimation'

export const aSkip: ExerciseAnimation = {
  catalogId: 'a-skip',
  frames: 36,
  keys: [
    // Left knee at hip height, toes up, hopping on the right foot.
    {
      t: 0.0,
      hip: [0, 1.0],
      lean: [2, 0],
      feet: { L: [-0.32, 0.6], R: [0.02, 0.19] },
      foot: { L: -5, R: 35 },
      armAngle: { L: 40, R: -40 },
      elbowAngle: -90,
    },
    // Land on the same foot with the knee still up.
    {
      t: 0.18,
      hip: [0, 0.92],
      feet: { L: [-0.3, 0.52], R: [0, 0.11] },
      foot: { L: -5, R: 10 },
    },
    // The raised foot comes down under the hip.
    {
      t: 0.34,
      hip: [0, 0.92],
      feet: { L: [-0.02, 0.12], R: [0.03, 0.13] },
      foot: 10,
      armAngle: 0,
    },
    // The other side.
    {
      t: 0.5,
      hip: [0, 1.0],
      feet: { L: [0.02, 0.19], R: [-0.32, 0.6] },
      foot: { L: 35, R: -5 },
      armAngle: { L: -40, R: 40 },
    },
    {
      t: 0.68,
      hip: [0, 0.92],
      feet: { L: [0, 0.11], R: [-0.3, 0.52] },
      foot: { L: 10, R: -5 },
    },
    {
      t: 0.84,
      hip: [0, 0.92],
      feet: { L: [0.03, 0.13], R: [-0.02, 0.12] },
      foot: 10,
      armAngle: 0,
    },
  ],
}
