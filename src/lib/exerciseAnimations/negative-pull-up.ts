import type { ExerciseAnimation } from '../exerciseAnimation'

export const negativePullUp: ExerciseAnimation = {
  catalogId: 'negative-pull-up',
  frames: 120,
  props: [{ kind: 'box', at: [0.06, 0], height: 0.25, width: 0.4 }, { kind: 'pullupBar' }],
  keys: [
    // Chin over the bar after the jump.
    { t: 0.0, hip: [0.04, 1.52], lean: [-6, 0], hands: [0, 2.05], feet: [0.3, 0.79] },
    { t: 0.1, hip: [0.04, 1.52], lean: [-6, 0], feet: [0.3, 0.79] },
    // Slow lowering all the way to straight arms.
    { t: 0.44, hip: [0.02, 1.29], lean: [-3, 0], feet: [0.22, 0.56] },
    { t: 0.76, hip: [0, 1.05], lean: [0, 0], feet: [0.12, 0.34] },
    { t: 0.86, hip: [0, 1.05], feet: [0.08, 0.34] },
    // Push off the box and jump back to the top.
    { t: 0.93, hip: [0.02, 1.16], feet: [0.08, 0.36] },
  ],
}
