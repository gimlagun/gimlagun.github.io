import type { ExerciseAnimation } from '../exerciseAnimation'

export const arnoldPress: ExerciseAnimation = {
  catalogId: 'arnold-press',
  frames: 60,
  load: 'dumbbell-end',
  keys: [
    // Dumbbells in front of the chin, palms facing the body.
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0.12, 1.38], armBend: -1 },
    // Rotating outward through shoulder height.
    { t: 0.25, hands: [0.0, 1.55] },
    // Locked out overhead.
    { t: 0.5, hip: [0, 0.9], lean: [-6, 0], hands: [-0.02, 1.88] },
    { t: 0.6, hip: [0, 0.9], lean: [-6, 0], hands: [-0.02, 1.88] },
  ],
}
