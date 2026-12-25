import type { ExerciseAnimation } from '../exerciseAnimation'

export const medicineBallChestPass: ExerciseAnimation = {
  catalogId: 'medicine-ball-chest-pass',
  frames: 66,
  props: [{ kind: 'wall', at: [-1.15, 0] }, { kind: 'ball' }],
  keys: [
    // Ball at the chest, knees soft.
    {
      t: 0.0,
      hip: [0.04, 0.86],
      lean: [6, 0],
      feet: { L: [-0.14, 0.09], R: [0.18, 0.09] },
      hands: [-0.2, 1.2],
      ball: [-0.26, 1.2],
      wrist: 0,
    },
    { t: 0.18 },
    // Push it straight ahead until the arms are long.
    {
      t: 0.3,
      hip: [-0.03, 0.88],
      lean: [9, 0],
      hands: [-0.6, 1.24],
      ball: [-0.72, 1.24],
    },
    { t: 0.38, ball: [-1.02, 1.26] },
    // Catch the rebound and bring it back in.
    { t: 0.52, ball: [-0.7, 1.22] },
    {
      t: 0.75,
      hip: [0.04, 0.86],
      lean: [6, 0],
      hands: [-0.2, 1.2],
      ball: [-0.26, 1.2],
    },
  ],
}
