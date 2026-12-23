import type { ExerciseAnimation } from '../exerciseAnimation'

export const downwardDog: ExerciseAnimation = {
  catalogId: 'downward-dog',
  frames: 120,
  keys: [
    {
      t: 0.0,
      hip: [0.1, 0.75],
      lean: [120, 10],
      hands: [-0.45, 0.06],
      feet: [0.45, 0.09],
      foot: 0,
      wrist: 0,
    },
    { t: 0.4, hip: [0.06, 0.79], lean: [123, 8], hands: [-0.47, 0.06], feet: [0.47, 0.06] },
    { t: 0.55, hip: [0.06, 0.79], lean: [123, 8], hands: [-0.47, 0.06], feet: [0.47, 0.06] },
    { t: 0.75, hip: [0.12, 0.73], lean: [118, 12], feet: [0.44, 0.1] },
  ],
}
