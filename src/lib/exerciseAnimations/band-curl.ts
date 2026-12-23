import type { ExerciseAnimation } from '../exerciseAnimation'

export const bandCurl: ExerciseAnimation = {
  catalogId: 'band-curl',
  frames: 48,
  band: true,
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [0.02, 0.86] },
    { t: 0.45, hands: [-0.26, 1.2], lean: [-2, 0] },
    { t: 0.55, hands: [-0.26, 1.2], lean: [-2, 0] },
  ],
}
