import type { ExerciseAnimation } from '../exerciseAnimation'

export const hollowBodyRock: ExerciseAnimation = {
  catalogId: 'hollow-body-rock',
  frames: 72,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.18],
      lean: [80, -10],
      hands: [-0.9, 0.48],
      thighAngle: 95,
      kneeAngle: 8,
      foot: 'follow',
    },
    { t: 0.5, hip: [0.04, 0.23], lean: [76, -14], hands: [-0.86, 0.54], thighAngle: 99 },
  ],
}
