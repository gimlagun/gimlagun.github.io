import type { ExerciseAnimation } from '../exerciseAnimation'

export const wallAngel: ExerciseAnimation = {
  catalogId: 'wall-angel',
  frames: 96,
  props: [{ kind: 'wall', at: [0.45, 0] }],
  keys: [
    {
      t: 0.0,
      hip: [0.12, 0.9],
      lean: [-4, 0],
      feet: [0, 0.09],
      hands: { L: [0.32, 1.2], R: [0.32, 1.2] },
    },
    { t: 0.3, hands: { L: [0.42, 1.55], R: [0.42, 1.55] } },
    { t: 0.5, hands: { L: [0.42, 1.55], R: [0.42, 1.55] } },
    { t: 0.7, hands: { L: [0.32, 1.2], R: [0.32, 1.2] } },
  ],
}
