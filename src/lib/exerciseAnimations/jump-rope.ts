import type { ExerciseAnimation } from '../exerciseAnimation'

export const jumpRope: ExerciseAnimation = {
  catalogId: 'jump-rope',
  frames: 12,
  props: [{ kind: 'rope' }],
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [2, 0], feet: [0, 0.09], hands: [-0.08, 1.0] },
    { t: 0.45, hip: [0, 0.96], feet: [0, 0.15], hands: [-0.02, 1.04] },
    { t: 0.5, hip: [0, 0.96], feet: [0, 0.15], hands: [-0.02, 1.04] },
  ],
}
