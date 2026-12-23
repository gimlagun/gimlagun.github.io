import type { ExerciseAnimation } from '../exerciseAnimation'

export const quadStretch: ExerciseAnimation = {
  catalogId: 'quad-stretch',
  frames: 96,
  keys: [
    {
      // Standing tall on the near leg, the far knee points at the floor and
      // the hand holds that ankle behind the hip.
      t: 0.0,
      hip: [0, 0.9],
      lean: [0, 0],
      feet: { L: [0, 0.09], R: [0.17, 0.84] },
      hands: { L: [-0.05, 0.86], R: [0.17, 0.86] },
      legBend: -1,
      foot: { L: 0, R: 'follow' },
    },
    {
      // Ease the heel to the glute and the knee slightly back to deepen the stretch.
      t: 0.4,
      feet: { L: [0, 0.09], R: [0.15, 0.92] },
      hands: { L: [-0.05, 0.86], R: [0.15, 0.94] },
    },
    {
      t: 0.6,
      feet: { L: [0, 0.09], R: [0.15, 0.92] },
      hands: { L: [-0.05, 0.86], R: [0.15, 0.94] },
    },
  ],
}
