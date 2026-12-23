import type { ExerciseAnimation } from '../exerciseAnimation'

export const diamondPushUp: ExerciseAnimation = {
  catalogId: 'diamond-push-up',
  frames: 48,
  keys: [
    {
      // Top: the arms are straight and the hands sit under the chest, closer
      // together than in a standard push-up.
      t: 0.0,
      hip: [-0.215, 0.381],
      lean: [67, 0],
      hands: [-0.45, 0.06],
      feet: [0.55, 0.06],
      foot: 160,
      wrist: 0,
    },
    { t: 0.5, hip: [-0.262, 0.233], lean: [78, 0] },
    { t: 0.6, hip: [-0.262, 0.233], lean: [78, 0] },
  ],
}
