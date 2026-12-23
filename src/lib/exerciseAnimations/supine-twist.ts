import type { ExerciseAnimation } from '../exerciseAnimation'

export const supineTwist: ExerciseAnimation = {
  catalogId: 'supine-twist',
  frames: 120,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.14],
      lean: [95, 0],
      hands: [0.0, 0.06],
      feet: { L: [0.3, 0.09], R: [0.3, 0.09] },
      foot: 0,
      wrist: 180,
      // Knees point up (folded legs on the back), not down through the floor.
      legBend: 1,
    },
    { t: 0.25, hip: [0.02, 0.16], lean: [88, 0], feet: { L: [0.22, 0.2], R: [0.36, 0.09] } },
    { t: 0.5, hip: [0.02, 0.16], lean: [88, 0], feet: { L: [0.36, 0.09], R: [0.22, 0.2] } },
    { t: 0.75, hip: [0.01, 0.15], feet: { L: [0.3, 0.12], R: [0.3, 0.12] } },
  ],
}
