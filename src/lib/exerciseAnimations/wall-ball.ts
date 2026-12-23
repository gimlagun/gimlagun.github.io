import type { ExerciseAnimation } from '../exerciseAnimation'

export const wallBall: ExerciseAnimation = {
  catalogId: 'wall-ball',
  frames: 60,
  props: [{ kind: 'wall', at: [-0.8, 0] }, { kind: 'ball' }],
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: [0, 0.09],
      hands: [-0.2, 1.2],
      ball: [-0.2, 1.2],
    },
    { t: 0.3, hip: [0.09, 0.58], lean: [15, 8], hands: [-0.25, 0.95], ball: [-0.25, 0.95] },
    { t: 0.45, hip: [0.09, 0.58], lean: [15, 8], hands: [-0.25, 0.95], ball: [-0.25, 0.95] },
    // The throw: the hands release overhead and the ball flies to the wall and back.
    { t: 0.65, hip: [0, 0.92], lean: [-2, 0], hands: [-0.1, 1.9], ball: [-0.3, 2.0] },
    { t: 0.72, ball: [-0.68, 2.35] },
    { t: 0.85, hip: [0, 0.92], lean: [0, 0], hands: [-0.2, 1.2], ball: [-0.2, 1.2] },
  ],
}
