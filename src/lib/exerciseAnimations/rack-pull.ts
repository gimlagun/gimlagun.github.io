import type { ExerciseAnimation } from '../exerciseAnimation'

export const rackPull: ExerciseAnimation = {
  catalogId: 'rack-pull',
  frames: 72,
  keys: [
    // Bar resting on the pins just below the knee: partial range of motion.
    {
      t: 0.0,
      hip: [0.17, 0.7],
      feet: [0, 0.09],
      lean: [40, 6],
      hands: [-0.07, 0.48],
      bar: [-0.07, 0.48],
      foot: 0,
    },
    { t: 0.2, hip: [0.1, 0.8], lean: [24, 4], hands: [-0.07, 0.62], bar: [-0.07, 0.62] },
    // Lockout: hips and knees extended, shoulders back.
    { t: 0.4, hip: [0, 0.92], lean: [-2, 0], hands: [-0.07, 0.85], bar: [-0.07, 0.85] },
    { t: 0.55, hip: [0, 0.92], lean: [-2, 0], hands: [-0.07, 0.85], bar: [-0.07, 0.85] },
    { t: 0.75, hip: [0.1, 0.8], lean: [24, 4], hands: [-0.07, 0.62], bar: [-0.07, 0.62] },
    { t: 0.92, hip: [0.17, 0.7], lean: [40, 6], hands: [-0.07, 0.48], bar: [-0.07, 0.48] },
  ],
}
