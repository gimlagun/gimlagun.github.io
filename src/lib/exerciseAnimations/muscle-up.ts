import type { ExerciseAnimation } from '../exerciseAnimation'

export const muscleUp: ExerciseAnimation = {
  catalogId: 'muscle-up',
  frames: 72,
  props: [{ kind: 'pullupBar' }],
  keys: [
    { t: 0.0, hip: [0, 1.05], hands: [0, 2.05], thighAngle: 5, kneeAngle: 15 },
    { t: 0.3, hip: [0.04, 1.45], lean: [-6, 0], kneeAngle: 30 },
    { t: 0.5, hip: [0.1, 1.78], lean: [35, 15], kneeAngle: 40 },
    { t: 0.65, hip: [0.03, 2.1], lean: [0, 0], thighAngle: 5, kneeAngle: 15 },
    { t: 0.8, hip: [0.03, 2.1], lean: [0, 0] },
  ],
}
