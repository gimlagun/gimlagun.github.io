import type { ExerciseAnimation } from '../exerciseAnimation'

export const kettlebellDeadlift: ExerciseAnimation = {
  catalogId: 'kettlebell-deadlift',
  frames: 72,
  load: 'kettlebell',
  loadUpright: true,
  keys: [
    // Hinged over the kettlebell between the feet, back flat, arms long.
    { t: 0.0, hip: [0.24, 0.6], lean: [60, 6], feet: [0, 0.09], hands: [-0.05, 0.31], wrist: 90 },
    // Halfway up the knees and hips extend together.
    { t: 0.22, hip: [0.13, 0.77], lean: [34, 5], hands: [-0.05, 0.635] },
    // Standing tall with the bell in front of the thighs.
    { t: 0.45, hip: [0, 0.92], lean: [-2, 0], hands: [-0.04, 0.85] },
    { t: 0.55, hip: [0, 0.92], lean: [-2, 0], hands: [-0.04, 0.85] },
    { t: 0.78, hip: [0.13, 0.77], lean: [34, 5], hands: [-0.05, 0.635] },
    { t: 0.95, hip: [0.24, 0.6], lean: [60, 6], hands: [-0.05, 0.31] },
  ],
}
