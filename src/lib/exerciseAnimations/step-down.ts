import type { ExerciseAnimation } from '../exerciseAnimation'

// The box top is at 0.3, so an ankle standing on it sits at 0.39.
export const stepDown: ExerciseAnimation = {
  catalogId: 'step-down',
  frames: 96,
  props: [{ kind: 'box', at: [0.1, 0], height: 0.3, width: 0.46 }],
  keys: [
    // Standing on the box with one foot hanging over the front edge.
    {
      t: 0.0,
      hip: [0, 1.22],
      lean: [0, 0],
      feet: { L: [0, 0.39], R: [-0.2, 0.45] },
      hands: [-0.12, 1.1],
    },
    // The standing leg bends slowly until the other heel brushes the floor.
    {
      t: 0.5,
      hip: [0.06, 0.86],
      lean: [24, 4],
      feet: { L: [0, 0.39], R: [-0.3, 0.12] },
      foot: { L: 0, R: -15 },
      hands: [-0.5, 0.98],
    },
    { t: 0.6 },
  ],
}
