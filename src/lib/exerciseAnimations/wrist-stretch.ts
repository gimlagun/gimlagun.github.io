import type { ExerciseAnimation } from '../exerciseAnimation'

export const wristStretch: ExerciseAnimation = {
  catalogId: 'wrist-stretch',
  frames: 120,
  keys: [
    // Palms down: kneel with the hands planted, then rock back onto the heels.
    {
      t: 0.0,
      hip: [0.02, 0.52],
      lean: [80, 10],
      hands: [-0.42, 0.06],
      feet: [0.45, 0.06],
      foot: 180,
      wrist: 0,
    },
    { t: 0.15, hip: [0.28, 0.44], lean: [98, 6] },
    { t: 0.3, hip: [0.28, 0.44], lean: [98, 6] },
    // Forward again, then turn the hands over for the palm-up half. The
    // negative angle keeps the flip turning upward instead of through the floor.
    { t: 0.42, hip: [0.02, 0.52], lean: [80, 10] },
    { t: 0.5, hands: [-0.15, 0.06], wrist: -180 },
    { t: 0.65, hip: [0.28, 0.44], lean: [98, 6] },
    { t: 0.8, hip: [0.28, 0.44], lean: [98, 6] },
    { t: 0.92, hip: [0.02, 0.52], lean: [80, 10] },
  ],
}
