import type { ExerciseAnimation } from '../exerciseAnimation'

export const wristStretch: ExerciseAnimation = {
  catalogId: 'wrist-stretch',
  frames: 72,
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.4, 1.05], wrist: 60 },
    { t: 0.35, hands: [-0.4, 1.25], wrist: -60 },
    { t: 0.5, hands: [-0.4, 1.25], wrist: -60 },
  ],
}
