import type { ExerciseAnimation } from '../exerciseAnimation'

export const stairClimbing: ExerciseAnimation = {
  catalogId: 'stair-climbing',
  frames: 24,
  props: [{ kind: 'stairs', at: [0.15, 0] }],
  keys: [
    {
      t: 0.0,
      hip: [0, 0.9],
      lean: [6, 0],
      feet: { L: [-0.42, 0.42], R: [0.02, 0.14] },
      hands: { L: [0.1, 1.0], R: [-0.1, 1.1] },
    },
    {
      t: 0.5,
      hip: [0, 0.92],
      feet: { L: [0.02, 0.14], R: [-0.42, 0.42] },
      hands: { L: [-0.1, 1.1], R: [0.1, 1.0] },
    },
  ],
}
