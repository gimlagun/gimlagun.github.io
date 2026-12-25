import type { ExerciseAnimation } from '../exerciseAnimation'

export const invertedRow: ExerciseAnimation = {
  catalogId: 'inverted-row',
  frames: 60,
  props: [{ kind: 'pullupBar' }],
  keys: [
    {
      t: 0.0,
      hip: [0.3, 0.3],
      lean: [72, 0],
      hands: [-0.22, 0.82],
      feet: [1.1, 0.06],
      // Heels on the floor, toes up.
      foot: -90,
      legBend: 1,
    },
    { t: 0.5, hip: [0.38, 0.5], lean: [72, 0] },
    { t: 0.6, hip: [0.38, 0.5], lean: [72, 0] },
  ],
}
