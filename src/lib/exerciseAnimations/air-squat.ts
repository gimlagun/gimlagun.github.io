import type { ExerciseAnimation } from '../exerciseAnimation'

export const airSquat: ExerciseAnimation = {
  catalogId: 'air-squat',
  frames: 60,
  keys: [
    { t: 0.0, hip: [0, 0.92], feet: [0, 0.09], lean: [0, 0], hands: [0.02, 0.86] },
    { t: 0.45, hip: [0.16, 0.42], lean: [18, 8], hands: [-0.3, 0.91] },
    { t: 0.55, hip: [0.16, 0.42], lean: [18, 8], hands: [-0.3, 0.91] },
  ],
}
