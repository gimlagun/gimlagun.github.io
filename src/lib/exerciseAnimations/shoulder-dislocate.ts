import type { ExerciseAnimation } from '../exerciseAnimation'

export const shoulderDislocate: ExerciseAnimation = {
  catalogId: 'shoulder-dislocate',
  frames: 120,
  props: [{ kind: 'band' }],
  // The band rotates from the front of the thighs, over the head and behind
  // the back, then back again. Hand targets sit past the arm's reach so the
  // elbows stay straight, and are sampled along the arc so the hands never
  // cut close to the shoulder between keys.
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: [0, 0.09],
      hands: { L: [-0.651, 0.755], R: [-0.728, 0.847] },
    },
    { t: 0.15, hands: { L: [-0.679, 1.974], R: [-0.594, 2.059] } },
    { t: 0.3, hands: { L: [-0.06, 2.28], R: [0.06, 2.28] } },
    { t: 0.45, hands: { L: [0.594, 2.059], R: [0.679, 1.974] } },
    { t: 0.525, hands: { L: [0.9, 1.38], R: [0.78, 1.32] } },
    { t: 0.6, hands: { L: [0.728, 0.847], R: [0.651, 0.755] } },
    { t: 0.675, hands: { L: [0.9, 1.38], R: [0.78, 1.32] } },
    { t: 0.75, hands: { L: [0.594, 2.059], R: [0.679, 1.974] } },
    { t: 0.85, hands: { L: [-0.06, 2.28], R: [0.06, 2.28] } },
    { t: 0.925, hands: { L: [-0.679, 1.974], R: [-0.594, 2.059] } },
  ],
}
