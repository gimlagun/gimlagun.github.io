import type { ExerciseAnimation } from '../exerciseAnimation'

export const deepSquatHold: ExerciseAnimation = {
  catalogId: 'deep-squat-hold',
  frames: 96,
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0.02, 0.86] },
    { t: 0.25, hip: [0.1, 0.44], lean: [28, 8], hands: [-0.26, 0.68] },
    { t: 0.5, hip: [0.1, 0.4], lean: [30, 8], hands: [-0.28, 0.64] },
    { t: 0.7, hip: [0.1, 0.44], lean: [28, 8], hands: [-0.26, 0.68] },
    { t: 0.85, hip: [0, 0.92], lean: [0, 0], hands: [0.02, 0.86] },
  ],
}
