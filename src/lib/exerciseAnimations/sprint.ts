import type { ExerciseAnimation } from '../exerciseAnimation'

// The running stride at full speed: more lean, a high front knee, the heel
// folding up to the glute and a long push behind.
export const sprint: ExerciseAnimation = {
  catalogId: 'sprint',
  frames: 14,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.89],
      lean: [13, 2],
      hands: { L: [0.24, 0.98], R: [-0.36, 1.26] },
      feet: { L: [-0.16, 0.11], R: [0.3, 0.52] },
      foot: { L: 10, R: 70 },
    },
    {
      t: 0.17,
      hip: [0, 0.87],
      feet: { L: [0.1, 0.11], R: [-0.02, 0.55] },
      foot: { L: 15, R: 40 },
    },
    // Long push off the toes, the other knee at hip height.
    {
      t: 0.34,
      hip: [0, 0.93],
      feet: { L: [0.4, 0.22], R: [-0.36, 0.5] },
      foot: { L: 60, R: 5 },
    },
    {
      t: 0.5,
      hip: [0, 0.89],
      hands: { L: [-0.36, 1.26], R: [0.24, 0.98] },
      feet: { L: [0.3, 0.52], R: [-0.16, 0.11] },
      foot: { L: 70, R: 10 },
    },
    {
      t: 0.67,
      hip: [0, 0.87],
      feet: { L: [-0.02, 0.55], R: [0.1, 0.11] },
      foot: { L: 40, R: 15 },
    },
    {
      t: 0.84,
      hip: [0, 0.93],
      feet: { L: [-0.36, 0.5], R: [0.4, 0.22] },
      foot: { L: 5, R: 60 },
    },
  ],
}
