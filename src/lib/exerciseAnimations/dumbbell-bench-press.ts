import type { ExerciseAnimation } from '../exerciseAnimation'

export const dumbbellBenchPress: ExerciseAnimation = {
  catalogId: 'dumbbell-bench-press',
  frames: 60,
  props: [{ kind: 'bench', at: [0, 0.45] }],
  load: 'dumbbell-end',
  keys: [
    {
      t: 0.0,
      hip: [0, 0.55],
      lean: [85, 5],
      feet: { L: [0.38, 0.09], R: [0.3, 0.09] },
      foot: 180,
      legBend: 1,
      hands: [-0.44, 1.09],
      armBend: -1,
    },
    { t: 0.45, hands: [-0.32, 0.68] },
    { t: 0.55, hands: [-0.32, 0.68] },
  ],
}
