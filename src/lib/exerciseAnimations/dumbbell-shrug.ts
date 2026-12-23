import type { ExerciseAnimation } from '../exerciseAnimation'

export const dumbbellShrug: ExerciseAnimation = {
  catalogId: 'dumbbell-shrug',
  frames: 48,
  load: 'dumbbell',
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0, 0.82] },
    // Shoulders rise toward the ears, arms stay straight.
    { t: 0.4, hands: [0, 0.87] },
    { t: 0.55, hands: [0, 0.87] },
  ],
}
