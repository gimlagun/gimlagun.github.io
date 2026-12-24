import type { ExerciseAnimation } from '../exerciseAnimation'

export const oneArmInvertedRow: ExerciseAnimation = {
  catalogId: 'one-arm-inverted-row',
  frames: 60,
  props: [{ kind: 'pullupBar', grip: 'L' }],
  keys: [
    // Hanging from the near hand, the free one resting on the chest.
    {
      t: 0.0,
      hip: [0.26, 0.18],
      lean: [82, 0],
      hands: { L: [-0.02, 0.75], R: [-0.08, 0.33] },
      armBend: -1,
      feet: [1.08, 0.06],
      // Heels on the floor, toes up.
      foot: -90,
      legBend: 1,
    },
    { t: 0.45, hip: [0.34, 0.43], lean: [62, 0], hands: { L: [-0.02, 0.75], R: [0.06, 0.66] } },
    { t: 0.55, hip: [0.34, 0.43], lean: [62, 0], hands: { L: [-0.02, 0.75], R: [0.06, 0.66] } },
  ],
}
