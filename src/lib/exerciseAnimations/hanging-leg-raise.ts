import type { ExerciseAnimation } from '../exerciseAnimation'

export const hangingLegRaise: ExerciseAnimation = {
  catalogId: 'hanging-leg-raise',
  frames: 84,
  props: [{ kind: 'pullupBar' }],
  keys: [
    { t: 0.0, hip: [0, 1.05], hands: [0, 2.05], thighAngle: 0, kneeAngle: 5 },
    { t: 0.5, hip: [0.03, 1.06], lean: [-3, 0], thighAngle: -80, kneeAngle: 20 },
    { t: 0.6, hip: [0.03, 1.06], lean: [-3, 0], thighAngle: -80, kneeAngle: 20 },
  ],
}
