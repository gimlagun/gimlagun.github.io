import type { ExerciseAnimation } from '../exerciseAnimation'

export const uprightRow: ExerciseAnimation = {
  catalogId: 'upright-row',
  frames: 60,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: [0, 0.09],
      hands: [-0.12, 0.84],
      bar: [-0.12, 0.84],
    },
    // Elbows lead high, bar glides up the torso to the chest.
    { t: 0.45, hands: [-0.2, 1.3], bar: [-0.2, 1.3] },
    { t: 0.55, hands: [-0.2, 1.3], bar: [-0.2, 1.3] },
  ],
}
