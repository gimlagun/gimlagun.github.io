import type { ExerciseAnimation } from '../exerciseAnimation'

export const hollowBodyRock: ExerciseAnimation = {
  catalogId: 'hollow-body-rock',
  frames: 72,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.18],
      lean: [80, -10],
      hands: [-0.95, 0.36],
      wrist: 180,
      thighAngle: 95,
      kneeAngle: 8,
      // Pointed, a little up from the line of the shins.
      foot: 200,
    },
    { t: 0.5, hip: [0.04, 0.23], lean: [76, -14], hands: [-0.92, 0.42], thighAngle: 99 },
  ],
}
