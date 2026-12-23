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
    // Sweep the dumbbell back along an arc around the shoulder, arms nearly
    // straight, until it hangs a little below the bench behind the head.
    { t: 0.15, hands: [-0.69, 1.04] },
    { t: 0.3, hands: [-0.97, 0.69] },
    { t: 0.45, hands: [-0.98, 0.45] },
    { t: 0.55, hands: [-0.98, 0.45] },
    // Pull it back up along the same arc.
    { t: 0.7, hands: [-0.97, 0.69] },
    { t: 0.85, hands: [-0.69, 1.04] },
  ],
}
