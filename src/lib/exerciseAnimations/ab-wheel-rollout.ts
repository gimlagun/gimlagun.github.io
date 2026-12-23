import type { ExerciseAnimation } from '../exerciseAnimation'

export const abWheelRollout: ExerciseAnimation = {
  catalogId: 'ab-wheel-rollout',
  frames: 60,
  props: [{ kind: 'wheel' }],
  keys: [
    // Kneeling tall over the wheel, knees on the floor under the hips.
    { t: 0.0, hip: [0.3, 0.46], lean: [75, 0], hands: [-0.22, 0.08], feet: [0.72, 0.06] },
    // Wheel rolls out, hips drift forward and drop, body near straight.
    { t: 0.45, hip: [0.1, 0.4], lean: [88, 0], hands: [-0.56, 0.08], feet: [0.52, 0.06] },
    { t: 0.55, hip: [0.1, 0.4], lean: [88, 0], hands: [-0.56, 0.08], feet: [0.52, 0.06] },
  ],
}
