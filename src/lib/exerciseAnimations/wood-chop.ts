import type { ExerciseAnimation } from '../exerciseAnimation'

export const woodChop: ExerciseAnimation = {
  catalogId: 'wood-chop',
  frames: 72,
  props: [{ kind: 'cable', at: [-0.55, 2.0] }],
  keys: [
    // Wide stance, hands high beside the cable side
    {
      t: 0.0,
      hip: [0, 0.85],
      lean: [-5, 0],
      feet: { L: [-0.25, 0.09], R: [0.25, 0.09] },
      hands: [-0.3, 1.68],
      twist: 20,
    },
    // Chop diagonally down across the body
    { t: 0.45, hands: [0.0, 0.75], lean: [15, 5], twist: -20 },
    { t: 0.55, hands: [0.0, 0.75], lean: [15, 5], twist: -20 },
  ],
}
