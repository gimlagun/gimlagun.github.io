import type { ExerciseAnimation } from '../exerciseAnimation'

export const overheadCableExtension: ExerciseAnimation = {
  catalogId: 'overhead-cable-extension',
  frames: 60,
  props: [{ kind: 'cable', at: [0.45, 0.3] }],
  keys: [
    // Facing away from the low pulley, hands behind the head, elbows up
    {
      t: 0.0,
      hip: [0, 0.89],
      lean: [8, 0],
      feet: { L: [-0.2, 0.09], R: [0.15, 0.09] },
      hands: [0.1, 1.6],
    },
    // Extend the arms overhead
    { t: 0.45, hands: [-0.12, 1.95] },
    { t: 0.55, hands: [-0.12, 1.95] },
  ],
}
