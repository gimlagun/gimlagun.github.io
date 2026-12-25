import type { ExerciseAnimation } from '../exerciseAnimation'

export const toesToBar: ExerciseAnimation = {
  catalogId: 'toes-to-bar',
  frames: 108,
  props: [{ kind: 'pullupBar' }],
  keys: [
    { t: 0.0, hip: [0, 1.05], hands: [0, 2.05], thighAngle: 0, kneeAngle: 5, foot: 'follow' },
    // The straight legs swing up until the toes touch the bar.
    { t: 0.5, hip: [0.15, 1.18], lean: [-10, 0], thighAngle: -170, kneeAngle: 5 },
    { t: 0.6, hip: [0.15, 1.18], lean: [-10, 0], thighAngle: -170, kneeAngle: 5 },
  ],
}
