import type { ExerciseAnimation } from '../exerciseAnimation'

export const splitSquat: ExerciseAnimation = {
  catalogId: 'split-squat',
  frames: 60,
  keys: [
    {
      t: 0,
      hip: [0, 0.85],
      lean: [0, 0],
      feet: { L: [-0.3, 0.09], R: [0.3, 0.19] },
      // The back foot stays up on its toes.
      foot: { L: 0, R: 70 },
      hands: [0.05, 0.95],
    },
    // Both feet stay planted while the hips drop straight down between them.
    { t: 0.5, hip: [0.05, 0.52], lean: [10, 3], hands: [0.02, 0.55] },
    { t: 0.6, hip: [0.05, 0.52], lean: [10, 3], hands: [0.02, 0.55] },
  ],
}
