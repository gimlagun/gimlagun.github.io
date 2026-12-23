import type { ExerciseAnimation } from '../exerciseAnimation'

export const backSquat: ExerciseAnimation = {
  catalogId: 'back-squat',
  frames: 72,
  keys: [
    // Back rack: bar on the upper back, hands on it, elbows down and back.
    {
      t: 0.0,
      hip: [0, 0.92],
      feet: [0, 0.09],
      lean: [0, 0],
      hands: [0.08, 1.41],
      armBend: -1,
      wrist: -60,
      bar: [0.08, 1.41],
    },
    { t: 0.45, hip: [0.22, 0.46], lean: [20, 10], hands: [0.1, 0.93], bar: [0.1, 0.93] },
    { t: 0.55, hip: [0.22, 0.46], lean: [20, 10], hands: [0.1, 0.93], bar: [0.1, 0.93] },
  ],
}
