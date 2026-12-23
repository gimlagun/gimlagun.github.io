import type { ExerciseAnimation } from '../exerciseAnimation'

export const tBarRow: ExerciseAnimation = {
  catalogId: 't-bar-row',
  frames: 48,
  keys: [
    // Hinged over a straddled bar, close grip hanging below the chest.
    {
      t: 0.0,
      hip: [0.12, 0.8],
      lean: [50, 10],
      feet: [0, 0.09],
      hands: [-0.29, 0.54],
      bar: [-0.29, 0.54],
    },
    // Pull the handle to the lower chest.
    { t: 0.45, hands: [-0.12, 0.72], bar: [-0.12, 0.72] },
    { t: 0.55, hands: [-0.12, 0.72], bar: [-0.12, 0.72] },
  ],
}
