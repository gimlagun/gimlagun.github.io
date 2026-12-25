import type { ExerciseAnimation } from '../exerciseAnimation'

export const pullUp: ExerciseAnimation = {
  catalogId: 'pull-up',
  frames: 72,
  props: [{ kind: 'pullupBar' }],
  keys: [
    { t: 0.0, hip: [0, 1.05], hands: [0, 2.05], thighAngle: 5, kneeAngle: 15 },
    { t: 0.5, hip: [0.04, 1.45], hands: [0, 2.05], lean: [-6, 0], kneeAngle: 30 },
    { t: 0.6, hip: [0.04, 1.45], hands: [0, 2.05], lean: [-6, 0], kneeAngle: 30 },
  ],
}
