import type { ExerciseAnimation } from '../exerciseAnimation'

export const armCircles: ExerciseAnimation = {
  catalogId: 'arm-circles',
  frames: 48,
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.45, 1.38] },
    { t: 0.125, hands: [-0.32, 1.7] },
    { t: 0.25, hands: [0, 1.83] },
    { t: 0.375, hands: [0.32, 1.7] },
    { t: 0.5, hands: [0.45, 1.38] },
    { t: 0.625, hands: [0.32, 1.06] },
    { t: 0.75, hands: [0, 0.93] },
    { t: 0.875, hands: [-0.32, 1.06] },
  ],
}
