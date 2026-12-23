import type { ExerciseAnimation } from '../exerciseAnimation'

export const pikePushUp: ExerciseAnimation = {
  catalogId: 'pike-push-up',
  frames: 48,
  keys: [
    {
      t: 0.0,
      hip: [0.1, 0.89],
      lean: [120, 20],
      hands: [-0.4, 0.06],
      feet: [0.35, 0.09],
      foot: 0,
      wrist: 0,
    },
    { t: 0.5, hip: [0.05, 0.65], lean: [125, 25] },
    { t: 0.6, hip: [0.05, 0.65], lean: [125, 25] },
  ],
}
