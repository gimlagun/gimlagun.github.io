import type { ExerciseAnimation } from '../exerciseAnimation'

export const treePose: ExerciseAnimation = {
  catalogId: 'tree-pose',
  frames: 144,
  view: 'front',
  keys: [
    // One foot on the inner thigh, the knee out, the arms wide for balance.
    {
      t: 0.0,
      hip: [0, 0.92],
      hipSide: -0.03,
      lean: [0, 0],
      frontFeet: { L: [0.04, 0.09], R: [0.0, 0.6] },
      frontHands: { L: [0.68, 1.36], R: [-0.74, 1.36] },
    },
    { t: 0.2 },
    // The arms grow overhead like branches.
    { t: 0.45, frontHands: { L: [0.06, 1.86], R: [-0.12, 1.86] } },
    { t: 0.75, hipSide: -0.02 },
  ],
}
