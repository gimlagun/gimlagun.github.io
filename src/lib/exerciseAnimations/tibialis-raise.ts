import type { ExerciseAnimation } from '../exerciseAnimation'

export const tibialisRaise: ExerciseAnimation = {
  catalogId: 'tibialis-raise',
  frames: 48,
  props: [{ kind: 'wall', at: [0.32, 0] }],
  keys: [
    // Back against the wall, legs straight and the heels out in front.
    {
      t: 0.0,
      hip: [0.14, 0.84],
      lean: [-10, -2],
      feet: [-0.23, 0.09],
      foot: 0,
    },
    // The toes lift toward the shins with the heels staying on the floor.
    { t: 0.4, foot: -45 },
    { t: 0.5 },
  ],
}
