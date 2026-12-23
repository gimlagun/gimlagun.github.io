import type { ExerciseAnimation } from '../exerciseAnimation'

export const yTWRaise: ExerciseAnimation = {
  catalogId: 'y-t-w-raise',
  frames: 72,
  load: 'dumbbell-end',
  keys: [
    {
      t: 0.0,
      hip: [0.05, 0.16],
      lean: [88, 0],
      feet: [0.88, 0.09],
      legBend: -1,
      foot: 180,
      hands: [-0.8, 0.3],
      armBend: 1,
    },
    { t: 0.3, hands: [-0.5, 0.5] },
    { t: 0.6, hands: [-0.3, 0.42], armBend: -1 },
    { t: 0.75, hands: [-0.3, 0.42], armBend: -1 },
  ],
}
