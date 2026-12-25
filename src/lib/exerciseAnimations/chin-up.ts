import type { ExerciseAnimation } from '../exerciseAnimation'

export const chinUp: ExerciseAnimation = {
  catalogId: 'chin-up',
  frames: 72,
  props: [{ kind: 'pullupBar' }],
  keys: [
    { t: 0.0, hip: [0, 1.05], hands: [-0.05, 2.05], thighAngle: 5, kneeAngle: 15 },
    { t: 0.45, hip: [0.04, 1.56], lean: [-8, 0], kneeAngle: 30 },
    { t: 0.55, hip: [0.04, 1.56], lean: [-8, 0], kneeAngle: 30 },
  ],
}
