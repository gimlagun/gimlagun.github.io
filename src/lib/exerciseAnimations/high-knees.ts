import type { ExerciseAnimation } from '../exerciseAnimation'

export const highKnees: ExerciseAnimation = {
  catalogId: 'high-knees',
  frames: 18,
  keys: [
    // Left knee at hip height, right arm forward.
    {
      t: 0.0,
      hip: [0, 0.93],
      lean: [2, 0],
      feet: { L: [-0.3, 0.52], R: [0, 0.11] },
      foot: { L: 10, R: 10 },
      armAngle: { L: 35, R: -35 },
      elbowAngle: -90,
    },
    { t: 0.25, hip: [0, 0.95], feet: { L: [-0.08, 0.3], R: [0.02, 0.17] }, armAngle: 0 },
    {
      t: 0.5,
      hip: [0, 0.93],
      feet: { L: [0, 0.11], R: [-0.3, 0.52] },
      armAngle: { L: -35, R: 35 },
    },
    { t: 0.75, hip: [0, 0.95], feet: { L: [0.02, 0.17], R: [-0.08, 0.3] }, armAngle: 0 },
  ],
}
