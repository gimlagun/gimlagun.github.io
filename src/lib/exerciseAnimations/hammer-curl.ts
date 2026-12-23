import type { ExerciseAnimation } from '../exerciseAnimation'

export const hammerCurl: ExerciseAnimation = {
  catalogId: 'hammer-curl',
  frames: 48,
  load: 'dumbbell',
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.05, 0.84] },
    { t: 0.45, hands: [-0.2, 1.2] },
    { t: 0.55, hands: [-0.2, 1.2] },
  ],
}
