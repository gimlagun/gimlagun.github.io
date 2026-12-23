import type { ExerciseAnimation } from '../exerciseAnimation'

export const cobraPressUp: ExerciseAnimation = {
  catalogId: 'cobra-press-up',
  frames: 72,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.12],
      lean: [95, 0],
      hands: [-0.4, 0.06],
      feet: [0.6, 0.06],
      foot: 180,
      wrist: 0,
    },
    { t: 0.4, hip: [0, 0.14], lean: [60, -25], hands: [-0.28, 0.06] },
    { t: 0.55, hip: [0, 0.14], lean: [60, -25], hands: [-0.28, 0.06] },
  ],
}
