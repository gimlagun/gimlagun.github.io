import type { ExerciseAnimation } from '../exerciseAnimation'

export const deadHang: ExerciseAnimation = {
  catalogId: 'dead-hang',
  frames: 120,
  props: [{ kind: 'pullupBar' }],
  keys: [
    { t: 0.0, hip: [0, 1.2], lean: [1, 0], hands: [0, 2.2], thighAngle: 4, kneeAngle: 12 },
    // Hold still; only a slight sway and the breath.
    { t: 0.5, hip: [0.015, 1.205], lean: [2, 0], thighAngle: 7 },
  ],
}
