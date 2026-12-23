import type { ExerciseAnimation } from '../exerciseAnimation'

export const reverseCurl: ExerciseAnimation = {
  catalogId: 'reverse-curl',
  frames: 48,
  keys: [
    // Overhand grip on the bar, arms hanging
    { t: 0.0, hip: [0, 0.92], feet: [0, 0.09], hands: [-0.1, 0.86], bar: [-0.1, 0.86] },
    // Curl to the chest, wrists kept neutral
    { t: 0.45, hands: [-0.27, 1.2], bar: [-0.27, 1.2], lean: [-3, 0] },
    { t: 0.55, hands: [-0.27, 1.2], bar: [-0.27, 1.2], lean: [-3, 0] },
  ],
}
