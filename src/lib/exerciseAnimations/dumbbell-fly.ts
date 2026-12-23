import type { ExerciseAnimation } from '../exerciseAnimation'

export const dumbbellFly: ExerciseAnimation = {
  catalogId: 'dumbbell-fly',
  frames: 60,
  props: [{ kind: 'bench', at: [0, 0.45] }],
  load: 'dumbbell-end',
  keys: [
    {
      // Dumbbells together over the chest, elbows slightly bent.
      t: 0.0,
      hip: [0, 0.55],
      lean: [85, 5],
      feet: { L: [0.38, 0.09], R: [0.3, 0.09] },
      foot: 180,
      legBend: 1,
      hands: [-0.42, 1.1],
      armBend: -1,
    },
    // Arms opened wide in an arc, hands level with the chest.
    { t: 0.5, hands: [-0.5, 0.64] },
    { t: 0.6, hands: [-0.5, 0.64] },
  ],
}
