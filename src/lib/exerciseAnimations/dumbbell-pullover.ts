import type { ExerciseAnimation } from '../exerciseAnimation'

export const dumbbellPullover: ExerciseAnimation = {
  catalogId: 'dumbbell-pullover',
  frames: 60,
  load: 'dumbbell-end',
  props: [{ kind: 'bench', at: [0, 0.45] }],
  keys: [
    // Lying on the bench, dumbbell held straight over the chest.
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
    // Arc the dumbbell back over and behind the head.
    { t: 0.45, hands: [-0.95, 0.68] },
    { t: 0.55, hands: [-0.95, 0.68] },
  ],
}
