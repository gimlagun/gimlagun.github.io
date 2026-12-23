import type { ExerciseAnimation } from '../exerciseAnimation'

export const frontSquat: ExerciseAnimation = {
  catalogId: 'front-squat',
  frames: 72,
  keys: [
    // Front rack: elbows forward and level, bar on the front of the shoulders,
    // wrists bent back under it.
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: [0, 0.09],
      hands: [-0.06, 1.5],
      wrist: 180,
      bar: [-0.08, 1.45],
    },
    { t: 0.45, hip: [0.15, 0.42], lean: [15, 8], hands: [-0.06, 0.97], bar: [-0.1, 0.91] },
    { t: 0.55, hip: [0.15, 0.42], lean: [15, 8], hands: [-0.06, 0.97], bar: [-0.1, 0.91] },
  ],
}
