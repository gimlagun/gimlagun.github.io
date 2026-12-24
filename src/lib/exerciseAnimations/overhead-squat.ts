import type { ExerciseAnimation } from '../exerciseAnimation'

export const overheadSquat: ExerciseAnimation = {
  catalogId: 'overhead-squat',
  frames: 72,
  keys: [
    // Bar locked out overhead, directly over the mid-foot.
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: [0, 0.09],
      hands: [0.05, 1.9],
      bar: [0.05, 1.9],
    },
    // Deep squat with the arms still vertical: torso stays upright.
    { t: 0.45, hip: [0.2, 0.42], lean: [20, 10], hands: [0.02, 1.4], bar: [0.02, 1.4] },
    { t: 0.55, hip: [0.2, 0.42], lean: [20, 10], hands: [0.02, 1.4], bar: [0.02, 1.4] },
  ],
}
