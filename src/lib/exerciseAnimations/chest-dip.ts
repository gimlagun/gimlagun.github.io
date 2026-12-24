import type { ExerciseAnimation } from '../exerciseAnimation'

export const chestDip: ExerciseAnimation = {
  catalogId: 'chest-dip',
  frames: 48,
  props: [{ kind: 'parallelBars' }],
  keys: [
    {
      t: 0.0,
      hip: [0, 0.95],
      lean: [8, 0],
      feet: null,
      kneeAngle: 80,
      foot: 150,
      hands: [0.05, 0.95],
    },
    { t: 0.45, hip: [0, 0.78] },
    { t: 0.55, hip: [0, 0.78] },
  ],
}
