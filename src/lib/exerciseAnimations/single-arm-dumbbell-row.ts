import type { ExerciseAnimation } from '../exerciseAnimation'

export const singleArmDumbbellRow: ExerciseAnimation = {
  catalogId: 'single-arm-dumbbell-row',
  frames: 48,
  load: 'dumbbell-end',
  loadSide: 'L',
  props: [{ kind: 'bench', at: [-0.2, 0.45] }],
  keys: [
    // Free hand on the bench, working arm hanging under the shoulder.
    {
      t: 0.0,
      hip: [0.15, 0.72],
      lean: [55, 10],
      feet: [0, 0.09],
      hands: { L: [-0.3, 0.42], R: [-0.42, 0.5] },
    },
    // Row the dumbbell to the hip while the other hand stays planted.
    { t: 0.45, hands: { L: [-0.12, 0.7], R: [-0.42, 0.5] } },
    { t: 0.55, hands: { L: [-0.12, 0.7], R: [-0.42, 0.5] } },
  ],
}
