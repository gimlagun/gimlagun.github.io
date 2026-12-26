import type { ExerciseAnimation } from '../exerciseAnimation'

export const wristStretch: ExerciseAnimation = {
  catalogId: 'wrist-stretch',
  frames: 240,
  keys: [
    // Palms down: kneel on all fours, shoulders over the planted hands. The hip
    // and lean of both rocking poses keep the arms straight and the knees still.
    {
      t: 0.0,
      hip: [0.03, 0.5],
      lean: [78, 0],
      hands: [-0.42, 0.06],
      feet: [0.45, 0.06],
      foot: 180,
      wrist: 0,
    },
    { t: 0.16, hip: [0.25, 0.43], lean: [75, 0] },
    { t: 0.24, hip: [0.25, 0.43], lean: [75, 0] },
    { t: 0.4, hip: [0.03, 0.5], lean: [78, 0] },
    // Lift the hands to turn them over for the palm-up half. The negative angle
    // keeps the flip turning upward instead of through the floor.
    { t: 0.45, hands: [-0.4, 0.11], wrist: -90 },
    { t: 0.5, hip: [0.07, 0.5], hands: [-0.38, 0.06], wrist: -180 },
    { t: 0.66, hip: [0.26, 0.42], lean: [74, 0] },
    { t: 0.74, hip: [0.26, 0.42], lean: [74, 0] },
    { t: 0.9, hip: [0.07, 0.5], lean: [78, 0] },
    { t: 0.95, hands: [-0.4, 0.11], wrist: -90 },
  ],
}
