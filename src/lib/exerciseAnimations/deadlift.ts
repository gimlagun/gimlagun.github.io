import type { ExerciseAnimation } from '../exerciseAnimation'

export const deadlift: ExerciseAnimation = {
  catalogId: 'deadlift',
  frames: 72,
  keys: [
    // Setup: shoulders over the bar, hips back, shins against the bar.
    {
      t: 0.0,
      hip: [0.25, 0.52],
      feet: [0, 0.09],
      lean: [60, 0],
      hands: [-0.07, 0.22],
      bar: [-0.07, 0.22],
      foot: 0,
    },
    // Legs drive: hips rise faster than the bar.
    { t: 0.12, hip: [0.2, 0.59], lean: [52, 6], hands: [-0.07, 0.33], bar: [-0.07, 0.33] },
    // Bar at the knee, torso still inclined.
    { t: 0.28, hip: [0.15, 0.69], lean: [38, 6], hands: [-0.07, 0.5], bar: [-0.07, 0.5] },
    // Hips extend, bar along the thighs.
    { t: 0.38, hip: [0.08, 0.79], lean: [22, 4], hands: [-0.07, 0.68], bar: [-0.07, 0.68] },
    // Lockout.
    { t: 0.48, hip: [0.0, 0.92], lean: [-2, 0], hands: [-0.07, 0.85], bar: [-0.07, 0.85] },
    { t: 0.58, hip: [0.0, 0.92], lean: [-2, 0], hands: [-0.07, 0.85], bar: [-0.07, 0.85] },
    // Descent: hips back first, then the knees bend as the bar passes them.
    { t: 0.68, hip: [0.06, 0.82], lean: [18, 4], hands: [-0.07, 0.72], bar: [-0.07, 0.72] },
    { t: 0.78, hip: [0.13, 0.7], lean: [34, 6], hands: [-0.07, 0.52], bar: [-0.07, 0.52] },
    { t: 0.88, hip: [0.2, 0.6], lean: [50, 6], hands: [-0.07, 0.34], bar: [-0.07, 0.34] },
    { t: 0.96, hip: [0.25, 0.53], lean: [58, 0], hands: [-0.07, 0.24], bar: [-0.07, 0.24] },
  ],
}
