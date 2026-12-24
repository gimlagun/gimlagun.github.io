import type { ExerciseAnimation } from '../exerciseAnimation'

export const shrimpSquat: ExerciseAnimation = {
  catalogId: 'shrimp-squat',
  frames: 72,
  keys: [
    {
      t: 0,
      hip: [0, 0.92],
      // The free leg is held behind with the knee bent.
      feet: { L: [0, 0.09], R: [0.45, 0.45] },
      // The held foot is pointed, in line with the shin.
      foot: { L: 0, R: 170 },
      hands: { L: [0.02, 0.9], R: [0.02, 0.9] },
    },
    {
      t: 0.45,
      hip: [0.05, 0.35],
      lean: [14, 6],
      // At the bottom the back knee comes close to the floor.
      feet: { L: [0, 0.09], R: [0.65, 0.25] },
      foot: { L: 0, R: 210 },
      hands: { L: [-0.3, 0.5], R: [-0.3, 0.5] },
    },
    {
      t: 0.55,
      hip: [0.05, 0.35],
      lean: [14, 6],
      feet: { L: [0, 0.09], R: [0.65, 0.25] },
      foot: { L: 0, R: 210 },
      hands: { L: [-0.3, 0.5], R: [-0.3, 0.5] },
    },
  ],
}
