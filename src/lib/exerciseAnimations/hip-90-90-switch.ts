import type { ExerciseAnimation } from '../exerciseAnimation'

export const hip9090Switch: ExerciseAnimation = {
  catalogId: 'hip-90-90-switch',
  frames: 96,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.2],
      lean: [6, 0],
      feet: { L: [-0.32, 0.09], R: [0.3, 0.09] },
      hands: [0.12, 0.2],
      foot: 'follow',
    },
    { t: 0.4, hip: [0.02, 0.24], lean: [10, 0], feet: { L: [0.3, 0.09], R: [-0.32, 0.09] } },
    {
      t: 0.6,
      hip: [0.02, 0.24],
      lean: [10, 0],
      feet: { L: [0.3, 0.09], R: [-0.32, 0.09] },
    },
  ],
}
