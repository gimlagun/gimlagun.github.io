import type { ExerciseAnimation } from '../exerciseAnimation'

export const deadBug: ExerciseAnimation = {
  catalogId: 'dead-bug',
  frames: 144,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.18],
      lean: [93, 0],
      // Lying on the back: both arms point at the ceiling and both knees sit
      // over the hips with the shins horizontal.
      hands: [-0.45, 0.69],
      feet: [0.43, 0.58],
      armBend: -1,
      legBend: 1,
      foot: 180,
      wrist: 0,
    },
    {
      // The right arm reaches overhead while the left leg extends out.
      t: 0.25,
      hands: { L: [-0.45, 0.69], R: [-0.99, 0.12] },
      feet: { L: [0.82, 0.19], R: [0.43, 0.58] },
    },
    {
      // Back to the tabletop before switching sides.
      t: 0.5,
      hands: [-0.45, 0.69],
      feet: [0.43, 0.58],
    },
    {
      // The left arm reaches overhead while the right leg extends out.
      t: 0.75,
      hands: { L: [-0.99, 0.12], R: [-0.45, 0.69] },
      feet: { L: [0.43, 0.58], R: [0.82, 0.19] },
    },
  ],
}
