import type { ExerciseAnimation } from '../exerciseAnimation'

export const closeGripBenchPress: ExerciseAnimation = {
  catalogId: 'close-grip-bench-press',
  frames: 60,
  props: [{ kind: 'bench', at: [0, 0.45] }],
  keys: [
    {
      // Lockout over the chest, hands shoulder-width.
      t: 0.0,
      hip: [0, 0.55],
      lean: [85, 5],
      feet: { L: [0.38, 0.09], R: [0.3, 0.09] },
      foot: 180,
      legBend: 1,
      hands: [-0.45, 1.1],
      bar: [-0.45, 1.1],
      armBend: -1,
    },
    // Bar touches the lower chest, elbows tucked close to the ribs.
    { t: 0.45, hands: [-0.25, 0.64], bar: [-0.25, 0.64] },
    { t: 0.55, hands: [-0.25, 0.64], bar: [-0.25, 0.64] },
  ],
}
