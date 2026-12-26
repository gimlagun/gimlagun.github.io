import type { ExerciseAnimation } from '../exerciseAnimation'

export const manMaker: ExerciseAnimation = {
  catalogId: 'man-maker',
  frames: 192,
  load: 'dumbbell',
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0.05, 0.86] },
    { t: 0.08, hip: [0.06, 0.45], lean: [72, 8], hands: [-0.45, 0.12] },
    // Fold, plant the dumbbells and jump back to a plank.
    // Airborne: hips up while the feet travel.
    { t: 0.12, hip: [0, 0.55], lean: [84, 0], feet: [0.4, 0.26], foot: 55 },
    { t: 0.16, hip: [-0.019, 0.479], lean: [69.5, 0], feet: [0.755, 0.19], foot: 70 },
    // Push-up.
    { t: 0.24, hip: [-0.06, 0.325], lean: [80.6, 0] },
    { t: 0.3, hip: [-0.019, 0.479], lean: [69.5, 0] },
    // Row one dumbbell, then the other.
    { t: 0.38, hands: { L: [-0.45, 0.12], R: [-0.2, 0.55] } },
    { t: 0.46, hands: { L: [-0.2, 0.55], R: [-0.45, 0.12] } },
    { t: 0.52, hands: [-0.45, 0.12] },
    { t: 0.56, hip: [0, 0.55], lean: [84, 0], feet: [0.45, 0.26], foot: 55 },
    // Jump the feet in, clean to the shoulders.
    { t: 0.6, hip: [0.06, 0.45], lean: [72, 8], feet: [0.12, 0.09], foot: 0 },
    { t: 0.68, hip: [0, 0.92], lean: [0, 0], hands: [-0.18, 1.32] },
    // Thruster: squat and press overhead.
    { t: 0.76, hip: [0.1, 0.5], lean: [12, 6], hands: [-0.18, 1.1] },
    { t: 0.88, hip: [0, 0.92], lean: [-4, 0], hands: [-0.02, 1.86] },
    { t: 0.94, hip: [0, 0.92], lean: [-4, 0], hands: [-0.02, 1.86] },
  ],
}
