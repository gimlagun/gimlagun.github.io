import type { ExerciseAnimation } from '../exerciseAnimation'

export const hollowHold: ExerciseAnimation = {
  catalogId: 'hollow-hold',
  frames: 144,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.1],
      lean: [80, -10],
      hands: [-0.9, 0.48],
      feet: null,
      thighAngle: 95,
      kneeAngle: 8,
      // Pointed, a little up from the line of the shins.
      foot: 200,
    },
    { t: 0.45, hip: [0, 0.12], thighAngle: 100 },
    { t: 0.55, hip: [0, 0.12], thighAngle: 100 },
  ],
}
