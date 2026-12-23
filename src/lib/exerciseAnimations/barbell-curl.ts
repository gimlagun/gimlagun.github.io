import type { ExerciseAnimation } from '../exerciseAnimation'

export const barbellCurl: ExerciseAnimation = {
  catalogId: 'barbell-curl',
  frames: 48,
  keys: [
    { t: 0.0, hip: [0, 0.92], feet: [0, 0.09], hands: [-0.1, 0.86], bar: [-0.1, 0.86] },
    { t: 0.45, hands: [-0.28, 1.22], bar: [-0.28, 1.22], lean: [-3, 0] },
    { t: 0.55, hands: [-0.28, 1.22], bar: [-0.28, 1.22], lean: [-3, 0] },
  ],
}
