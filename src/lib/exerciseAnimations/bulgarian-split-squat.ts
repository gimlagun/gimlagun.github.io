import type { ExerciseAnimation } from '../exerciseAnimation'

export const bulgarianSplitSquat: ExerciseAnimation = {
  catalogId: 'bulgarian-split-squat',
  frames: 60,
  load: 'dumbbell-end',
  props: [{ kind: 'bench', at: [0.6, 0.38] }],
  keys: [
    {
      t: 0.0,
      hip: [0, 0.78],
      lean: [6, 2],
      feet: { L: [-0.25, 0.09], R: [0.3, 0.43] },
      // The back foot rests on its laces on the bench.
      foot: { L: 0, R: 180 },
      // Arms hang straight: the hands sit a full arm length below the shoulders.
      hands: [-0.06, 0.697],
    },
    { t: 0.45, hip: [0, 0.48], hands: [-0.06, 0.397] },
    { t: 0.55, hip: [0, 0.48], hands: [-0.06, 0.397] },
  ],
}
