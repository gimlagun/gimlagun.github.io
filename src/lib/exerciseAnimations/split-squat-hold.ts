import type { ExerciseAnimation } from '../exerciseAnimation'

export const splitSquatHold: ExerciseAnimation = {
  catalogId: 'split-squat-hold',
  frames: 144,
  keys: [
    {
      t: 0,
      hip: [0, 0.85],
      lean: [0, 0],
      feet: { L: [-0.3, 0.09], R: [0.3, 0.19] },
      foot: { L: 0, R: 70 },
      hands: [0.05, 0.95],
    },
    // Down once, and a long stop with the back knee off the floor.
    { t: 0.24, hip: [0.05, 0.52], lean: [10, 3], hands: [0.02, 0.55] },
    { t: 0.78, hip: [0.05, 0.52], lean: [10, 3], hands: [0.02, 0.55] },
  ],
}
