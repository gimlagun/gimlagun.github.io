import type { ExerciseAnimation } from '../exerciseAnimation'

export const pushUp: ExerciseAnimation = {
  catalogId: 'push-up',
  frames: 48,
  keys: [
    {
      t: 0.0,
      hip: [-0.23, 0.344],
      lean: [70, 0],
      hands: [-0.45, 0.06],
      feet: [0.55, 0.06],
      foot: 0,
    },
    { t: 0.5, hip: [-0.262, 0.233], lean: [78, 0] },
    { t: 0.6, hip: [-0.262, 0.233], lean: [78, 0] },
  ],
}
