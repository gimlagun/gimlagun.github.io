import type { ExerciseAnimation } from '../exerciseAnimation'

export const sumoDeadlift: ExerciseAnimation = {
  catalogId: 'sumo-deadlift',
  frames: 72,
  keys: [
    // Wide stance: hips low and close to the bar, torso much more upright than a
    // conventional pull, arms hanging vertically between the knees.
    {
      t: 0.0,
      hip: [0.16, 0.5],
      feet: [0, 0.09],
      lean: [42, 0],
      hands: [-0.03, 0.22],
      bar: [-0.03, 0.22],
      foot: 0,
    },
    { t: 0.15, hip: [0.12, 0.58], lean: [38, 4], hands: [-0.03, 0.32], bar: [-0.03, 0.32] },
    { t: 0.3, hip: [0.07, 0.7], lean: [28, 4], hands: [-0.03, 0.5], bar: [-0.03, 0.5] },
    { t: 0.42, hip: [0.02, 0.84], lean: [12, 2], hands: [-0.03, 0.7], bar: [-0.03, 0.7] },
    // Lockout.
    { t: 0.5, hip: [0, 0.92], lean: [-2, 0], hands: [-0.03, 0.85], bar: [-0.03, 0.85] },
    { t: 0.6, hip: [0, 0.92], lean: [-2, 0], hands: [-0.03, 0.85], bar: [-0.03, 0.85] },
    // Lower under control.
    { t: 0.72, hip: [0.07, 0.72], lean: [26, 4], hands: [-0.03, 0.52], bar: [-0.03, 0.52] },
    { t: 0.86, hip: [0.13, 0.57], lean: [38, 2], hands: [-0.03, 0.32], bar: [-0.03, 0.32] },
    { t: 0.96, hip: [0.16, 0.51], lean: [42, 0], hands: [-0.03, 0.23], bar: [-0.03, 0.23] },
  ],
}
