import type { ExerciseAnimation } from '../exerciseAnimation'

export const wallAngel: ExerciseAnimation = {
  catalogId: 'wall-angel',
  frames: 96,
  props: [{ kind: 'wall', at: [0.32, 0] }],
  keys: [
    {
      t: 0.0,
      hip: [0.12, 0.9],
      lean: -3,
      feet: [0.06, 0.09],
      hands: [0.28, 1.4],
      armBend: -1,
      wrist: -90,
    },
    { t: 0.3, hands: [0.28, 1.8] },
    { t: 0.5, hands: [0.28, 1.8] },
    { t: 0.7, hands: [0.28, 1.4] },
  ],
}
