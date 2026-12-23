import type { ExerciseAnimation } from '../exerciseAnimation'

export const pigeonStretch: ExerciseAnimation = {
  catalogId: 'pigeon-stretch',
  frames: 120,
  keys: [
    {
      // Front leg folded under the hip (shin across the floor), back leg
      // extended behind, torso propped up on the hands.
      t: 0.0,
      hip: [0, 0.2],
      lean: [40, 15],
      feet: { L: [0.03, 0.08], R: [0.78, 0.06] },
      hands: [-0.4, 0.06],
      armBend: -1,
      foot: 160,
      wrist: 0,
    },
    // Walk the hands out and fold forward over the front shin, chest above the floor.
    { t: 0.45, hip: [0, 0.2], lean: [65, 25], hands: [-0.75, 0.06] },
    { t: 0.6, hip: [0, 0.2], lean: [65, 25], hands: [-0.75, 0.06] },
  ],
}
