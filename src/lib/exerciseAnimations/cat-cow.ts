import type { ExerciseAnimation } from '../exerciseAnimation'

export const catCow: ExerciseAnimation = {
  catalogId: 'cat-cow',
  frames: 96,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.5],
      lean: [80, 20],
      hands: [-0.45, 0.06],
      feet: [0.43, 0.06],
      foot: 180,
      wrist: 0,
    },
    { t: 0.5, hip: [0, 0.54], lean: [100, -20], hands: [-0.45, 0.06], feet: [0.43, 0.06] },
  ],
}
