import type { ExerciseAnimation } from '../exerciseAnimation'

export const declineBenchPress: ExerciseAnimation = {
  catalogId: 'decline-bench-press',
  frames: 60,
  props: [{ kind: 'bench', at: [0.1, 0.62], angle: -20 }],
  keys: [
    {
      // Head lower than the hips, feet hooked at the top of the bench.
      t: 0.0,
      hip: [0.1, 0.72],
      lean: [110, 5],
      feet: { L: [0.38, 0.4], R: [0.3, 0.4] },
      foot: 180,
      legBend: 1,
      hands: [-0.4, 1.1],
      bar: [-0.4, 1.1],
      armBend: -1,
    },
    // Bar touches the lower chest.
    { t: 0.45, hands: [-0.28, 0.74], bar: [-0.28, 0.74] },
    { t: 0.55, hands: [-0.28, 0.74], bar: [-0.28, 0.74] },
  ],
}
