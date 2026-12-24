import type { ExerciseAnimation } from '../exerciseAnimation'

export const benchDip: ExerciseAnimation = {
  catalogId: 'bench-dip',
  frames: 48,
  props: [{ kind: 'bench', at: [-0.15, 0.5], length: 0.6 }],
  keys: [
    {
      // Hands on the bench behind the body, legs out front, arms straight.
      t: 0.0,
      hip: [0.02, 0.6],
      lean: [3, 0],
      hands: [-0.11, 0.53],
      feet: [0.65, 0.09],
      // Heels on the floor, toes up.
      foot: -120,
      legBend: 1,
      armBend: 1,
      // Fingers over the front edge of the bench.
      wrist: 180,
    },
    // Elbows bend back to about 90 degrees as the hips drop.
    { t: 0.5, hip: [0.02, 0.38] },
    { t: 0.6, hip: [0.02, 0.38] },
  ],
}
