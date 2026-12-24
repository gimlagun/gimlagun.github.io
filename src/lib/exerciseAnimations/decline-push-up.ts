import type { ExerciseAnimation } from '../exerciseAnimation'

export const declinePushUp: ExerciseAnimation = {
  catalogId: 'decline-push-up',
  frames: 48,
  props: [{ kind: 'bench', at: [0.85, 0.6], length: 0.5 }],
  keys: [
    {
      // Feet up on a bench, body in one line sloping down to the hands.
      t: 0.0,
      hip: [-0.105, 0.671],
      lean: [98.3, 0],
      hands: [-0.56, 0.06],
      feet: [0.712, 0.79],
      foot: 70,
      wrist: 0,
    },
    { t: 0.5, hip: [-0.062, 0.501], lean: [110.5, 0] },
    { t: 0.6, hip: [-0.062, 0.501], lean: [110.5, 0] },
  ],
}
