import type { ExerciseAnimation } from '../exerciseAnimation'

export const plank: ExerciseAnimation = {
  catalogId: 'plank',
  frames: 120,
  keys: [
    {
      t: 0.0,
      hip: [-0.255, 0.279],
      lean: [83.8, 0],
      hands: [-0.972, 0.06],
      feet: [0.567, 0.19],
      foot: 70,
      wrist: 0,
    },
    { t: 0.5, hip: [-0.255, 0.284] },
  ],
}
