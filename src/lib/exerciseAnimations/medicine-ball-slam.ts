import type { ExerciseAnimation } from '../exerciseAnimation'

export const medicineBallSlam: ExerciseAnimation = {
  catalogId: 'medicine-ball-slam',
  frames: 90,
  props: [{ kind: 'ball' }],
  keys: [
    // Reach tall with the ball overhead, up on the toes.
    {
      t: 0.0,
      hip: [0, 0.95],
      lean: [-5, 0],
      feet: [0, 0.12],
      hands: [-0.02, 1.9],
      ball: [-0.02, 2.0],
    },
    // Slam it down hard in front of the feet.
    { t: 0.2, hip: [0.1, 0.8], lean: [25, 5], hands: [-0.2, 1.2], ball: [-0.2, 1.2] },
    {
      t: 0.3,
      hip: [0.15, 0.55],
      lean: [50, 10],
      feet: [0, 0.09],
      hands: [-0.36, 0.3],
      ball: [-0.36, 0.13],
    },
    // Squat, pick the ball up and stand.
    { t: 0.5, hip: [0.12, 0.5], lean: [45, 10], hands: [-0.36, 0.22], ball: [-0.36, 0.13] },
    { t: 0.62, hip: [0.12, 0.5], lean: [45, 10], hands: [-0.36, 0.22], ball: [-0.36, 0.2] },
    { t: 0.75, hip: [0, 0.8], lean: [10, 0], hands: [0.0, 1.2], ball: [0.0, 1.2] },
    {
      t: 0.9,
      hip: [0, 0.95],
      lean: [-5, 0],
      feet: [0, 0.12],
      hands: [-0.02, 1.9],
      ball: [-0.02, 2.0],
    },
  ],
}
