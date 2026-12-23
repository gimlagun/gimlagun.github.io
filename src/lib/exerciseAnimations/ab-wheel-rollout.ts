import type { ExerciseAnimation } from '../exerciseAnimation'

export const abWheelRollout: ExerciseAnimation = {
  catalogId: 'ab-wheel-rollout',
  frames: 60,
  props: [{ kind: 'wheel' }],
  keys: [
    { t: 0.0, hip: [0.25, 0.34], lean: [55, 5], hands: [-0.22, 0.08], feet: [0.45, 0.06] },
    { t: 0.45, hip: [0.15, 0.3], lean: [85, 5], hands: [-0.65, 0.08] },
    { t: 0.55, hip: [0.15, 0.3], lean: [85, 5], hands: [-0.65, 0.08] },
  ],
}
