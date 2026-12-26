import type { ExerciseAnimation } from '../exerciseAnimation'

export const lSit: ExerciseAnimation = {
  catalogId: 'l-sit',
  frames: 144,
  props: [{ kind: 'parallelBars' }],
  keys: [
    {
      t: 0.0,
      hip: [0, 0.98],
      lean: [4, 0],
      hands: [0.02, 0.9],
      thighAngle: -88,
      kneeAngle: 2,
      // Toes pointed, in line with the legs.
      foot: -10,
    },
    { t: 0.5, thighAngle: -90 },
    { t: 0.6, thighAngle: -90 },
  ],
}
