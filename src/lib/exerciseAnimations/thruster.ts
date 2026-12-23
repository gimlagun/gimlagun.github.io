import type { ExerciseAnimation } from '../exerciseAnimation'

export const thruster: ExerciseAnimation = {
  catalogId: 'thruster',
  frames: 48,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: [0, 0.09],
      hands: [-0.15, 1.35],
      bar: [-0.15, 1.35],
    },
    { t: 0.3, hip: [0.09, 0.58], lean: [15, 8], hands: [-0.22, 1.12], bar: [-0.22, 1.12] },
    { t: 0.45, hip: [0.09, 0.58], lean: [15, 8], hands: [-0.22, 1.12], bar: [-0.22, 1.12] },
    { t: 0.7, hip: [0, 0.92], lean: [-4, 0], hands: [-0.02, 1.88], bar: [-0.02, 1.88] },
    { t: 0.8, hip: [0, 0.92], lean: [-4, 0], hands: [-0.02, 1.88], bar: [-0.02, 1.88] },
  ],
}
