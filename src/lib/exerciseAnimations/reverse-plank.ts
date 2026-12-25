import type { ExerciseAnimation } from '../exerciseAnimation'

export const reversePlank: ExerciseAnimation = {
  catalogId: 'reverse-plank',
  frames: 120,
  keys: [
    // Sitting with straight legs, the hands on the floor behind the hips.
    {
      t: 0.0,
      hip: [0.025, 0.14],
      lean: [35, 0],
      hands: [-0.336, 0.06],
      feet: [0.85, 0.09],
      legBend: 1,
      foot: 240,
      wrist: 0,
    },
    // Lift the hips until shoulders, hips and heels are in one line, and hold.
    { t: 0.22, hip: [0.089, 0.415], lean: [66.8, 0], foot: 215 },
    { t: 0.78 },
  ],
}
