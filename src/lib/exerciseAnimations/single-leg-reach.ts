import type { ExerciseAnimation } from '../exerciseAnimation'

export const singleLegReach: ExerciseAnimation = {
  catalogId: 'single-leg-reach',
  frames: 144,
  keys: [
    // Standing on one leg, the other foot just off the floor.
    {
      t: 0.0,
      hip: [0, 0.91],
      lean: [0, 0],
      feet: { L: [-0.04, 0.2], R: [0, 0.09] },
      hands: [0.06, 0.98],
    },
    // Reach the foot forward over a bent standing knee.
    {
      t: 0.2,
      hip: [0.1, 0.78],
      lean: [16, 4],
      feet: { L: [-0.42, 0.15], R: [0, 0.09] },
      hands: [0.12, 0.85],
    },
    { t: 0.28 },
    // Back to the center.
    {
      t: 0.48,
      hip: [0, 0.91],
      lean: [0, 0],
      feet: { L: [-0.04, 0.2], R: [0, 0.09] },
      hands: [0.06, 0.98],
    },
    // Reach it behind.
    {
      t: 0.7,
      hip: [0.04, 0.78],
      lean: [24, 4],
      feet: { L: [0.5, 0.18], R: [0, 0.09] },
      foot: { L: 45, R: 0 },
      hands: [0.05, 0.86],
    },
    { t: 0.78 },
  ],
}
