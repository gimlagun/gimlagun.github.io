import type { ExerciseAnimation } from '../exerciseAnimation'

export const diamondPushUp: ExerciseAnimation = {
  catalogId: 'diamond-push-up',
  frames: 48,
  keys: [
    {
      // Top: the arms are straight and the hands sit under the chest, closer
      // together than in a standard push-up.
      t: 0.0,
      hip: [-0.198, 0.428],
      lean: [73.2, 0],
      hands: [-0.45, 0.06],
      feet: [0.593, 0.19],
      foot: 70,
      wrist: 0,
    },
    { t: 0.5, hip: [-0.229, 0.279], lean: [83.8, 0] },
    { t: 0.6, hip: [-0.229, 0.279], lean: [83.8, 0] },
  ],
}
