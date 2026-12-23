import type { ExerciseAnimation } from '../exerciseAnimation'

export const running: ExerciseAnimation = {
  catalogId: 'running',
  frames: 18,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.9],
      lean: [6, 2],
      hands: { L: [0.2, 1.0], R: [-0.22, 1.12] },
      feet: { L: [-0.18, 0.35], R: [0.3, 0.16] },
      foot: 'follow',
    },
    {
      t: 0.5,
      hip: [0, 0.92],
      hands: { L: [-0.22, 1.12], R: [0.2, 1.0] },
      feet: { L: [0.3, 0.16], R: [-0.18, 0.35] },
    },
  ],
}
