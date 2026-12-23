import type { ExerciseAnimation } from '../exerciseAnimation'

export const hangingKneeRaise: ExerciseAnimation = {
  catalogId: 'hanging-knee-raise',
  frames: 60,
  props: [{ kind: 'pullupBar' }],
  keys: [
    { t: 0.0, hip: [0, 1.05], hands: [0, 2.05], thighAngle: 0, kneeAngle: 5 },
    { t: 0.5, hip: [0.03, 1.06], lean: [-3, 0], thighAngle: -60, kneeAngle: 90 },
    { t: 0.6, hip: [0.03, 1.06], lean: [-3, 0], thighAngle: -60, kneeAngle: 90 },
  ],
}
