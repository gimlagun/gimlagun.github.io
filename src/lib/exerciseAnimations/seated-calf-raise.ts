import type { ExerciseAnimation } from '../exerciseAnimation'

export const seatedCalfRaise: ExerciseAnimation = {
  catalogId: 'seated-calf-raise',
  frames: 60,
  props: [
    { kind: 'box', at: [-0.62, 0], height: 0.12, width: 0.18 },
    { kind: 'bench', at: [-0.16, 0.44], length: 0.04 },
    { kind: 'calfRaise' },
  ],
  keys: [
    // Seated, balls of the feet on the platform edge, heels dropped below it.
    {
      t: 0.0,
      hip: [0, 0.53],
      lean: [5, 5],
      feet: [-0.4, 0.08],
      hands: [-0.3, 0.63],
      foot: -15,
    },
    // Raise the heels: the knees lift the pad while the hips stay on the seat.
    { t: 0.4, feet: [-0.425, 0.21], hands: [-0.29, 0.76], foot: 35 },
    { t: 0.55, feet: [-0.425, 0.21], hands: [-0.29, 0.76], foot: 35 },
  ],
}
