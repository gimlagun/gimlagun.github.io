import type { ExerciseAnimation } from '../exerciseAnimation'

export const straightArmPulldown: ExerciseAnimation = {
  catalogId: 'straight-arm-pulldown',
  frames: 48,
  props: [{ kind: 'cable', at: [-0.55, 2.0] }, { kind: 'barEnd' }],
  keys: [
    // Slight hinge, straight arms reaching up and forward to the bar.
    {
      t: 0.0,
      hip: [0.08, 0.9],
      lean: [14, 4],
      feet: [0, 0.09],
      hands: [-0.65, 1.55],
      armBend: -1,
    },
    // Sweep the straight arms down in an arc.
    { t: 0.15, hands: [-0.66, 1.28] },
    { t: 0.28, hands: [-0.55, 1.05] },
    { t: 0.38, hands: [-0.33, 0.86] },
    // Finish with the bar at the thighs, arms still straight.
    { t: 0.45, hands: [-0.05, 0.8] },
    { t: 0.55, hands: [-0.05, 0.8] },
  ],
}
