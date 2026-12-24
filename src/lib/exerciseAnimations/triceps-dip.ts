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
      armBend: -1,
      thighAngle: -5,
      kneeAngle: -40,
      // Feet relaxed, hanging a little forward of the shins (toward +x).
      foot: 110,
    },
    { t: 0.45, hip: [0, 0.79], kneeAngle: -70 },
    { t: 0.55, hip: [0, 0.79], kneeAngle: -70 },
  ],
}
