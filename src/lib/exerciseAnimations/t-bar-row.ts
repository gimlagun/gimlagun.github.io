import type { ExerciseAnimation } from '../exerciseAnimation'

export const tBarRow: ExerciseAnimation = {
  catalogId: 't-bar-row',
  frames: 60,
  props: [{ kind: 'anchoredBar', at: [1.15, 0.03] }],
  keys: [
    // Hinged over a straddled bar anchored on the floor behind the feet.
    {
      t: 0.0,
      hip: [0.12, 0.8],
      lean: [50, 10],
      feet: [0, 0.09],
      hands: [-0.29, 0.54],
    },
    // Pull the handle to the lower chest, along the arc around the anchor.
    { t: 0.45, hands: [-0.203, 0.74] },
    { t: 0.55, hands: [-0.203, 0.74] },
  ],
}
