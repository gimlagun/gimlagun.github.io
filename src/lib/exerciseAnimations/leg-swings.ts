import type { ExerciseAnimation } from '../exerciseAnimation'

export const legSwings: ExerciseAnimation = {
  catalogId: 'leg-swings',
  frames: 72,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: { L: [0, 0.09], R: [0.04, 0.09] },
      hands: { L: [0.06, 0.95], R: [0.06, 0.95] },
    },
    { t: 0.2, lean: [2, 0], feet: { L: [0, 0.09], R: [-0.5, 0.55] } },
    { t: 0.45, feet: { L: [0, 0.09], R: [0.04, 0.09] } },
    { t: 0.7, lean: [-2, 0], feet: { L: [0, 0.09], R: [0.5, 0.4] } },
  ],
}
