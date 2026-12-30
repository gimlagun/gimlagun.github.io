import type { ExerciseAnimation } from '../exerciseAnimation'

export const chinOverBarHold: ExerciseAnimation = {
  catalogId: 'chin-over-bar-hold',
  frames: 120,
  props: [{ kind: 'pullupBar' }],
  keys: [
    {
      t: 0.0,
      hip: [0.04, 1.56],
      lean: [-8, 0],
      hands: [-0.05, 2.05],
      thighAngle: 5,
      kneeAngle: 30,
    },
    // Hold still; only the breath.
    { t: 0.5, hip: [0.04, 1.55], lean: [-7, 0], thighAngle: 6 },
  ],
}
