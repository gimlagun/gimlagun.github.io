import type { ExerciseAnimation } from '../exerciseAnimation'

export const pikeHold: ExerciseAnimation = {
  catalogId: 'pike-hold',
  frames: 120,
  keys: [
    {
      t: 0,
      hip: [0.15, 0.82],
      lean: [118, 18],
      hands: [-0.38, 0.06],
      feet: [0.38, 0.09],
      foot: 0,
      wrist: 0,
    },
    { t: 0.5, hip: [0.17, 0.84], lean: [120, 18] },
    { t: 0.6, hip: [0.17, 0.84], lean: [120, 18] },
  ],
}
