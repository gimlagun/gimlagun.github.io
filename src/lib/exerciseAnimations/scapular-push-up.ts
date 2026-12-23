import type { ExerciseAnimation } from '../exerciseAnimation'

export const scapularPushUp: ExerciseAnimation = {
  catalogId: 'scapular-push-up',
  frames: 60,
  keys: [
    {
      t: 0.0,
      hip: [-0.262, 0.25],
      lean: [77, 0],
      hands: [-0.97, 0.06],
      feet: [0.55, 0.06],
      foot: 0,
      wrist: 0,
    },
    { t: 0.3, hip: [-0.262, 0.21], lean: [80, 0] },
    { t: 0.55, hip: [-0.262, 0.26], lean: [76, 0] },
    { t: 0.75, hip: [-0.262, 0.25], lean: [77, 0] },
  ],
}
