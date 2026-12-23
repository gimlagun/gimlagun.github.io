import type { ExerciseAnimation } from '../exerciseAnimation'

export const pallofPress: ExerciseAnimation = {
  catalogId: 'pallof-press',
  frames: 72,
  props: [{ kind: 'band' }],
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: { L: [-0.1, 0.09], R: [0.1, 0.09] },
      hands: { L: [0.0, 1.25], R: [0.0, 1.15] },
    },
    { t: 0.4, hands: { L: [-0.4, 1.3], R: [-0.4, 1.18] }, lean: [2, 0] },
    { t: 0.55, hands: { L: [-0.4, 1.3], R: [-0.4, 1.18] }, lean: [2, 0] },
  ],
}
