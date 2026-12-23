import type { ExerciseAnimation } from '../exerciseAnimation'

export const inclinePushUp: ExerciseAnimation = {
  catalogId: 'incline-push-up',
  frames: 48,
  props: [{ kind: 'bench', at: [-0.35, 0.4] }],
  keys: [
    {
      t: 0.0,
      hip: [-0.128, 0.664],
      lean: [45, 0],
      hands: [-0.45, 0.45],
      feet: [0.459, 0.07],
      foot: 0,
    },
    { t: 0.5, hip: [-0.242, 0.522], lean: [57, 0] },
    { t: 0.6, hip: [-0.242, 0.522], lean: [57, 0] },
  ],
}
