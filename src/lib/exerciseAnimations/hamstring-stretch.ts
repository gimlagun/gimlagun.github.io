import type { ExerciseAnimation } from '../exerciseAnimation'

export const hamstringStretch: ExerciseAnimation = {
  catalogId: 'hamstring-stretch',
  frames: 120,
  keys: [
    { t: 0.0, hip: [0.1, 0.85], lean: [60, 5], feet: [0, 0.09], hands: [-0.25, 0.75] },
    { t: 0.45, hands: [-0.45, 0.55] },
    { t: 0.55, hands: [-0.45, 0.55] },
  ],
}
