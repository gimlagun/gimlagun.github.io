import type { ExerciseAnimation } from '../exerciseAnimation'

export const scapularPullUp: ExerciseAnimation = {
  catalogId: 'scapular-pull-up',
  frames: 60,
  props: [{ kind: 'pullupBar' }],
  keys: [
    { t: 0.0, hip: [0, 1.05], lean: [2, 0], hands: [0, 2.05], thighAngle: 5, kneeAngle: 15 },
    { t: 0.4, hip: [0, 1.12], lean: [-3, 0] },
    { t: 0.55, hip: [0, 1.12], lean: [-3, 0] },
  ],
}
