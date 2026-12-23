import type { ExerciseAnimation } from '../exerciseAnimation'

export const barbellRow: ExerciseAnimation = {
  catalogId: 'barbell-row',
  frames: 48,
  keys: [
    {
      t: 0.0,
      hip: [0.15, 0.75],
      lean: [55, 10],
      feet: [0, 0.09],
      hands: [-0.35, 0.45],
      bar: [-0.35, 0.45],
    },
    { t: 0.45, hands: [-0.15, 0.75], bar: [-0.15, 0.75] },
    { t: 0.55, hands: [-0.15, 0.75], bar: [-0.15, 0.75] },
  ],
}
