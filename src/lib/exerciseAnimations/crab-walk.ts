import type { ExerciseAnimation } from '../exerciseAnimation'

export const crabWalk: ExerciseAnimation = {
  catalogId: 'crab-walk',
  frames: 48,
  keys: [
    // Belly up, hands behind the hips. The left hand and right foot swing.
    {
      t: 0.0,
      hip: [0, 0.28],
      lean: [-46, -4],
      hands: { L: [0.42, 0.14], R: [0.42, 0.06] },
      feet: { L: [-0.42, 0.09], R: [-0.42, 0.17] },
      foot: 0,
      wrist: 0,
    },
    {
      t: 0.25,
      hip: [0, 0.265],
      hands: { L: [0.34, 0.06], R: [0.48, 0.06] },
      feet: { L: [-0.35, 0.09], R: [-0.5, 0.09] },
    },
    // Mirrored: the right hand and left foot swing.
    {
      t: 0.5,
      hip: [0, 0.28],
      hands: { L: [0.42, 0.06], R: [0.42, 0.14] },
      feet: { L: [-0.42, 0.17], R: [-0.42, 0.09] },
    },
    {
      t: 0.75,
      hip: [0, 0.265],
      hands: { L: [0.48, 0.06], R: [0.34, 0.06] },
      feet: { L: [-0.5, 0.09], R: [-0.35, 0.09] },
    },
  ],
}
