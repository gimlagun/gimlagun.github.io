import type { ExerciseAnimation } from '../exerciseAnimation'

export const declinePushUp: ExerciseAnimation = {
  catalogId: 'decline-push-up',
  frames: 48,
  props: [{ kind: 'bench', at: [0.85, 0.6], length: 0.5 }],
  keys: [
    {
      // Feet up on a bench, body in one line sloping down to the hands.
      t: 0.0,
      hip: [-0.1, 0.62],
      lean: [92, 0],
      hands: [-0.56, 0.06],
      feet: [0.62, 0.65],
      foot: 120,
      wrist: 0,
    },
    { t: 0.5, hip: [-0.15, 0.42], lean: [100, 0] },
    { t: 0.6, hip: [-0.15, 0.42], lean: [100, 0] },
  ],
}
