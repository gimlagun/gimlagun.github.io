import type { ExerciseAnimation } from '../exerciseAnimation'

export const tricepsDip: ExerciseAnimation = {
  catalogId: 'triceps-dip',
  frames: 48,
  props: [{ kind: 'parallelBars' }],
  keys: [
    {
      t: 0.0,
      hip: [0, 0.96],
      lean: [3, 0],
      hands: [0, 0.96],
      thighAngle: 10,
      kneeAngle: 50,
      foot: 'follow',
    },
    { t: 0.45, hip: [0, 0.79] },
    { t: 0.55, hip: [0, 0.79] },
  ],
}
