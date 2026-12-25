import type { ExerciseAnimation } from '../exerciseAnimation'

export const burpee: ExerciseAnimation = {
  catalogId: 'burpee',
  frames: 96,
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0.05, 0.86] },
    // Squat and fold before the hands drop, so they can reach the floor.
    { t: 0.08, hip: [0.04, 0.55], lean: [55, 8], hands: [0.0, 0.6] },
    { t: 0.15, hip: [0.06, 0.45], lean: [72, 8], hands: [-0.45, 0.07] },
    // Airborne: hips up while the feet travel.
    { t: 0.225, hip: [0, 0.55], lean: [84, 0], feet: [0.4, 0.26], foot: 55 },
    { t: 0.3, hip: [-0.013, 0.447], lean: [71.9, 0], feet: [0.77, 0.19], foot: 70 },
    { t: 0.38, hip: [-0.049, 0.299], lean: [82.4, 0] },
    { t: 0.48, hip: [-0.013, 0.447], lean: [71.9, 0] },
    { t: 0.54, hip: [0, 0.55], lean: [84, 0], feet: [0.45, 0.26], foot: 55 },
    { t: 0.6, hip: [0.06, 0.45], lean: [72, 8], hands: [-0.45, 0.07], feet: [0.12, 0.09], foot: 0 },
    { t: 0.75, hip: [0, 0.98], lean: [0, 0], hands: [-0.05, 1.95], feet: [0, 0.18] },
    { t: 0.85, hip: [0, 0.92], lean: [0, 0], hands: [0.05, 0.86], feet: [0, 0.09] },
  ],
}
