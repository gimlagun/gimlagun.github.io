import type { ExerciseAnimation } from '../exerciseAnimation'

// Straight arms circling at full reach around the shoulder (1.38 m).
export const armCircles: ExerciseAnimation = {
  catalogId: 'arm-circles',
  frames: 216,
  keys: [
    { t: 0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.54, 1.38] },
    { t: 0.0625, hands: [-0.49, 1.58] },
    { t: 0.125, hands: [-0.38, 1.76] },
    { t: 0.1875, hands: [-0.2, 1.87] },
    { t: 0.25, hands: [-0.0, 1.92] },
    { t: 0.3125, hands: [0.2, 1.87] },
    { t: 0.375, hands: [0.38, 1.76] },
    { t: 0.4375, hands: [0.49, 1.58] },
    { t: 0.5, hands: [0.54, 1.38] },
    { t: 0.5625, hands: [0.49, 1.18] },
    { t: 0.625, hands: [0.38, 1.0] },
    { t: 0.6875, hands: [0.2, 0.89] },
    { t: 0.75, hands: [0.0, 0.84] },
    { t: 0.8125, hands: [-0.2, 0.89] },
    { t: 0.875, hands: [-0.38, 1.0] },
    { t: 0.9375, hands: [-0.49, 1.18] },
  ],
}
