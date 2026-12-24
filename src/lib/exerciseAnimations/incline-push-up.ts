import type { ExerciseAnimation } from '../exerciseAnimation'

export const inclinePushUp: ExerciseAnimation = {
  catalogId: 'incline-push-up',
  frames: 48,
  props: [{ kind: 'bench', at: [-0.35, 0.4] }],
  keys: [
    {
      t: 0.0,
      hip: [-0.093, 0.703],
      lean: [51.6, 0],
      hands: [-0.45, 0.45],
      feet: [0.555, 0.19],
      foot: 70,
      wrist: 0,
    },
    { t: 0.5, hip: [-0.181, 0.564], lean: [63, 0] },
    { t: 0.6, hip: [-0.181, 0.564], lean: [63, 0] },
  ],
}
