import type { ExerciseAnimation } from '../exerciseAnimation'

export const hamstringWalkout: ExerciseAnimation = {
  catalogId: 'hamstring-walkout',
  frames: 144,
  keys: [
    {
      // Top of a glute bridge, hips held high throughout.
      t: 0.0,
      hip: [-0.17, 0.4],
      lean: [165, -63],
      hands: [0.04, 0.05],
      feet: { L: [0.18, 0.09], R: [0.18, 0.09] },
      foot: 180,
      wrist: 180,
      legBend: 1,
    },
    // Walk the heels out one at a time.
    { t: 0.1, feet: { L: [0.38, 0.08], R: [0.18, 0.09] }, foot: { L: 215, R: 180 } },
    { t: 0.2, feet: { L: [0.38, 0.08], R: [0.38, 0.08] }, foot: 215 },
    { t: 0.3, feet: { L: [0.58, 0.07], R: [0.38, 0.08] } },
    { t: 0.4, feet: { L: [0.58, 0.07], R: [0.58, 0.07] } },
    { t: 0.5 },
    // And back in.
    { t: 0.6, feet: { L: [0.38, 0.08], R: [0.58, 0.07] } },
    { t: 0.7, feet: { L: [0.38, 0.08], R: [0.38, 0.08] } },
    { t: 0.8, feet: { L: [0.18, 0.09], R: [0.38, 0.08] }, foot: { L: 180, R: 215 } },
    { t: 0.9, feet: { L: [0.18, 0.09], R: [0.18, 0.09] }, foot: 180 },
  ],
}
