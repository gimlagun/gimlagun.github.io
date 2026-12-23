import type { ExerciseAnimation } from '../exerciseAnimation'

export const invertedRow: ExerciseAnimation = {
  catalogId: 'inverted-row',
  frames: 48,
  props: [{ kind: 'pullupBar' }],
  keys: [
    {
      t: 0.0,
      hip: [0.28, 0.15],
      lean: [68, 0],
      hands: [-0.22, 0.82],
      feet: [1.1, 0.06],
      foot: 0,
    },
    { t: 0.5, hip: [0.38, 0.5], lean: [72, 0] },
    { t: 0.6, hip: [0.38, 0.5], lean: [72, 0] },
  ],
}
