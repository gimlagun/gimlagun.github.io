import type { ExerciseAnimation } from '../exerciseAnimation'

export const tricepsPushdown: ExerciseAnimation = {
  catalogId: 'triceps-pushdown',
  frames: 48,
  props: [{ kind: 'cable', at: [-0.32, 1.72] }],
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.22, 1.3] },
    { t: 0.45, hands: [-0.12, 0.84] },
    { t: 0.55, hands: [-0.12, 0.84] },
  ],
}
