import type { ExerciseAnimation } from '../exerciseAnimation'

export const cableFly: ExerciseAnimation = {
  catalogId: 'cable-fly',
  frames: 60,
  props: [{ kind: 'cable', at: [0.45, 1.2] }],
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [-5, 0], feet: [0, 0.09], hands: [0, 1.08] },
    { t: 0.45, hands: [-0.44, 1.24] },
    { t: 0.55, hands: [-0.44, 1.24] },
  ],
}
