import type { ExerciseAnimation } from '../exerciseAnimation'

export const airSquat: ExerciseAnimation = {
  catalogId: 'air-squat',
  frames: 60,
  keys: [
    { t: 0.0, hip: [0, 0.92], feet: [0, 0.09], lean: [0, 0], hands: [0.02, 0.86] },
    { t: 0.45, hip: [0.08, 0.58], lean: [18, 8], hands: [-0.35, 1.15] },
    { t: 0.55, hip: [0.08, 0.58], lean: [18, 8], hands: [-0.35, 1.15] },
  ],
}
