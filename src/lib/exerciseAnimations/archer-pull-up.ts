import type { ExerciseAnimation } from '../exerciseAnimation'

export const archerPullUp: ExerciseAnimation = {
  catalogId: 'archer-pull-up',
  frames: 144,
  view: 'front',
  props: [{ kind: 'pullupBar' }],
  keys: [
    // Dead hang from a wide grip. The front hand targets never move.
    {
      t: 0.0,
      hip: [0, 1.175],
      hipSide: 0,
      hands: [0, 2.05],
      frontHands: { L: [0.54, 2.05], R: [-0.54, 2.05] },
      thighAngle: 5,
      kneeAngle: 15,
    },
    // Pull to the left hand while the right arm stays long.
    { t: 0.2, hip: [0, 1.49], hipSide: 0.18, kneeAngle: 30 },
    { t: 0.3, hip: [0, 1.49], hipSide: 0.18, kneeAngle: 30 },
    { t: 0.5, hip: [0, 1.175], hipSide: 0, kneeAngle: 15 },
    // The same to the right.
    { t: 0.7, hip: [0, 1.49], hipSide: -0.18, kneeAngle: 30 },
    { t: 0.8, hip: [0, 1.49], hipSide: -0.18, kneeAngle: 30 },
  ],
}
