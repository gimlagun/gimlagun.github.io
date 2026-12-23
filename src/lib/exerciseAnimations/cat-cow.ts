import type { ExerciseAnimation } from '../exerciseAnimation'

export const catCow: ExerciseAnimation = {
  catalogId: 'cat-cow',
  frames: 96,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.5],
      lean: [67.5, 20],
      hands: [-0.45, 0.06],
      feet: [0.43, 0.06],
      foot: 180,
      wrist: 0,
    },
    { t: 0.5, lean: [87.5, -20], hands: [-0.45, 0.06], feet: [0.43, 0.06] },
  ],
}
