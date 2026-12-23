import type { ExerciseAnimation } from '../exerciseAnimation'

export const frontSquat: ExerciseAnimation = {
  catalogId: 'front-squat',
  frames: 72,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: [0, 0.09],
      hands: [-0.15, 1.35],
      bar: [-0.15, 1.35],
      armBend: -1,
    },
    { t: 0.45, hip: [0.15, 0.42], lean: [15, 8], hands: [-0.16, 0.96], bar: [-0.16, 0.96] },
    { t: 0.55, hip: [0.15, 0.42], lean: [15, 8], hands: [-0.16, 0.96], bar: [-0.16, 0.96] },
  ],
}
