import type { ExerciseAnimation } from '../exerciseAnimation'

export const inclineBenchPress: ExerciseAnimation = {
  catalogId: 'incline-bench-press',
  frames: 60,
  props: [{ kind: 'bench', at: [0.04, 0.4], angle: 30 }],
  keys: [
    {
      t: 0.0,
      hip: [0.1, 0.5],
      lean: [60, 5],
      feet: { L: [0.33, 0.09], R: [0.27, 0.09] },
      foot: 180,
      legBend: 1,
      hands: [-0.3, 1.24],
      bar: [-0.3, 1.24],
      armBend: -1,
    },
    { t: 0.45, hands: [-0.2, 0.77], bar: [-0.2, 0.77] },
    { t: 0.55, hands: [-0.2, 0.77], bar: [-0.2, 0.77] },
  ],
}
