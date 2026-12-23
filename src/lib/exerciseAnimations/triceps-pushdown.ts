import type { ExerciseAnimation } from '../exerciseAnimation'

export const tricepsPushdown: ExerciseAnimation = {
  catalogId: 'triceps-pushdown',
  frames: 48,
  props: [{ kind: 'cable', at: [0.25, 1.6] }],
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.2, 1.28] },
    { t: 0.45, hands: [0, 0.82] },
    { t: 0.55, hands: [0, 0.82] },
  ],
}
