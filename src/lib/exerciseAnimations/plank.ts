import type { ExerciseAnimation } from '../exerciseAnimation'

export const plank: ExerciseAnimation = {
  catalogId: 'plank',
  frames: 72,
  keys: [
    {
      t: 0.0,
      hip: [-0.262, 0.233],
      lean: [78, 0],
      hands: [-0.972, 0.06],
      feet: [0.55, 0.06],
      foot: 0,
      wrist: 0,
    },
    { t: 0.5, hip: [-0.262, 0.238] },
  ],
}
