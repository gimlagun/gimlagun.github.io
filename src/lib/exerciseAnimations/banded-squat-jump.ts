import type { ExerciseAnimation } from '../exerciseAnimation'

export const bandedSquatJump: ExerciseAnimation = {
  catalogId: 'banded-squat-jump',
  frames: 72,
  keys: [
    // Tall, with the bands held at the chest.
    { t: 0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.16, 1.3] },
    { t: 0.12, hip: [0, 0.92] },
    { t: 0.3, hip: [0.14, 0.58], lean: [24, 6], hands: [-0.26, 1.0] },
    // A low jump: the bands pull down.
    { t: 0.38, hip: [-0.02, 0.98], lean: [4, 0], feet: [0, 0.16], foot: 45, hands: [-0.18, 1.4] },
    { t: 0.45, hip: [-0.02, 1.11], feet: [0, 0.29], foot: 35, hands: [-0.18, 1.5] },
    // Land soft and stand up again.
    { t: 0.6, hip: [0.12, 0.62], lean: [22, 6], feet: [0, 0.09], foot: 0, hands: [-0.26, 1.02] },
    { t: 0.85, hip: [0, 0.92], lean: [0, 0], hands: [-0.16, 1.3] },
  ],
}
