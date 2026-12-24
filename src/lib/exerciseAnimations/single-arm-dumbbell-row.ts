import type { ExerciseAnimation } from '../exerciseAnimation'

export const singleArmDumbbellRow: ExerciseAnimation = {
  catalogId: 'single-arm-dumbbell-row',
  frames: 48,
  load: 'dumbbell-end',
  loadSide: 'L',
  props: [{ kind: 'bench', at: [0.24, 0.45] }],
  keys: [
    // Far knee and hand on the bench, near foot on the floor, back flat.
    // The working arm hangs beside the bench under the shoulder.
    {
      t: 0.0,
      hip: [0.1, 0.86],
      lean: [80, 5],
      feet: { L: [0.02, 0.09], R: [0.5, 0.5] },
      hands: { L: [-0.3, 0.4], R: [-0.3, 0.5] },
      // The kneeling leg rests its laces on the bench.
      foot: { L: 0, R: 180 },
      // The support hand lies flat on the bench.
      wrist: { L: 'follow', R: 0 },
    },
    // Row the dumbbell to the hip, elbow close, support hand planted.
    { t: 0.45, hands: { L: [-0.06, 0.74], R: [-0.3, 0.5] } },
    { t: 0.55, hands: { L: [-0.06, 0.74], R: [-0.3, 0.5] } },
  ],
}
