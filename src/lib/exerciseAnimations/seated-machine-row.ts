import type { ExerciseAnimation } from '../exerciseAnimation'

export const seatedMachineRow: ExerciseAnimation = {
  catalogId: 'seated-machine-row',
  frames: 60,
  props: [{ kind: 'rowMachine' }, { kind: 'barEnd' }],
  keys: [
    // Chest on the pad, arms long.
    {
      t: 0.0,
      hip: [0.1, 0.52],
      lean: [4, 0],
      feet: [-0.32, 0.09],
      hands: [-0.42, 0.9],
    },
    // Elbows past the ribs while the chest stays on the pad.
    { t: 0.45, hands: [-0.1, 0.84] },
    { t: 0.55, hands: [-0.1, 0.84] },
  ],
}
