import type { ExerciseAnimation } from '../exerciseAnimation'

export const thruster: ExerciseAnimation = {
  catalogId: 'thruster',
  frames: 78,
  keys: [
    // Front rack, as in the front squat.
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: [0, 0.09],
      hands: [-0.06, 1.5],
      wrist: 180,
      bar: [-0.08, 1.45],
    },
    { t: 0.3, hip: [0.15, 0.42], lean: [15, 8], hands: [-0.06, 0.97], bar: [-0.1, 0.91] },
    { t: 0.45, hip: [0.15, 0.42], lean: [15, 8], hands: [-0.06, 0.97], bar: [-0.1, 0.91] },
    { t: 0.7, hip: [0, 0.92], lean: [-4, 0], hands: [-0.02, 1.88], bar: [-0.02, 1.88] },
    { t: 0.8, hip: [0, 0.92], lean: [-4, 0], hands: [-0.02, 1.88], bar: [-0.02, 1.88] },
  ],
}
