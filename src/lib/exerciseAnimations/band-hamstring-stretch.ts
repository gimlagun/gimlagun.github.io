import type { ExerciseAnimation } from '../exerciseAnimation'

export const bandHamstringStretch: ExerciseAnimation = {
  catalogId: 'band-hamstring-stretch',
  frames: 120,
  band: 'near',
  keys: [
    {
      // Lying on the back, one leg up with the band round the foot.
      t: 0.0,
      hip: [0, 0.14],
      lean: [95, 0],
      hands: [-0.05, 0.43],
      feet: { L: [0.45, 0.6], R: [0.8, 0.12] },
      armBend: -1,
      // Lying face up: the knees bend upward and the toes point up.
      legBend: 1,
      foot: { L: -75, R: -90 },
    },
    {
      t: 0.5,
      foot: { L: -15, R: -90 },
      hands: [-0.14, 0.53],
      feet: { L: [0.18, 0.95], R: [0.8, 0.12] },
    },
    {
      t: 0.6,
      foot: { L: -15, R: -90 },
      hands: [-0.14, 0.53],
      feet: { L: [0.18, 0.95], R: [0.8, 0.12] },
    },
  ],
}
