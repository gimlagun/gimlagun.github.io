import type { ExerciseAnimation } from '../exerciseAnimation'

export const hamstringStretch: ExerciseAnimation = {
  catalogId: 'hamstring-stretch',
  frames: 120,
  keys: [
    { t: 0.0, hip: [0.2, 0.86], lean: [70, 30], feet: [0, 0.09], hands: [-0.2, 0.4] },
    { t: 0.45, hands: [-0.2, 0.4] },
    { t: 0.55, hands: [-0.2, 0.4] },
  ],
}
