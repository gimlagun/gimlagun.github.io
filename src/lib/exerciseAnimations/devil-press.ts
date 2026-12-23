import type { ExerciseAnimation } from '../exerciseAnimation'

export const devilPress: ExerciseAnimation = {
  catalogId: 'devil-press',
  frames: 72,
  load: 'dumbbell',
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0.05, 0.86] },
    // Fold and plant the dumbbells.
    { t: 0.1, hip: [0.06, 0.45], lean: [72, 8], hands: [-0.45, 0.12] },
    // Jump back, chest to the floor.
    { t: 0.22, hip: [-0.2, 0.4], lean: [75, 0], feet: [0.45, 0.06], hands: [-0.45, 0.12] },
    { t: 0.3, hip: [-0.24, 0.3], lean: [80, 0] },
    { t: 0.38, hip: [-0.2, 0.4], lean: [75, 0] },
    // Jump the feet in and stand with the bells swinging up.
    { t: 0.5, hip: [0.06, 0.45], lean: [72, 8], feet: [0.12, 0.09] },
    { t: 0.62, hip: [0.06, 0.7], lean: [20, 5], hands: [0.1, 0.6] },
    { t: 0.78, hip: [0, 0.92], lean: [-4, 0], hands: [-0.02, 1.86] },
    { t: 0.9, hip: [0, 0.92], lean: [-4, 0], hands: [-0.02, 1.86] },
  ],
}
