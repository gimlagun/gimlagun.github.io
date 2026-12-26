import type { ExerciseAnimation } from '../exerciseAnimation'

export const cleanAndPress: ExerciseAnimation = {
  catalogId: 'clean-and-press',
  frames: 198,
  load: 'dumbbell',
  keys: [
    { t: 0.0, hip: [0.12, 0.55], lean: [50, 15], feet: [0, 0.09], hands: [-0.15, 0.25] },
    { t: 0.25, hip: [0, 0.92], lean: [0, 0], hands: [-0.18, 1.32] },
    { t: 0.45, hip: [0, 0.92], lean: [0, 0], hands: [-0.18, 1.32] },
    { t: 0.7, hip: [0, 0.9], lean: [-5, 0], hands: [-0.02, 1.84] },
    { t: 0.8, hip: [0, 0.9], lean: [-5, 0], hands: [-0.02, 1.84] },
  ],
}
