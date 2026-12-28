import type { ExerciseAnimation } from '../exerciseAnimation'

export const wallPushUp: ExerciseAnimation = {
  catalogId: 'wall-push-up',
  frames: 48,
  props: [{ kind: 'wall', at: [-0.8, 0] }],
  keys: [
    // Leaning on straight arms, one line from the feet to the head.
    { t: 0.0, hip: [-0.13, 0.9], lean: [9, 0], feet: [0, 0.09], hands: [-0.74, 1.36], wrist: 90 },
    // The body tips toward the wall as the elbows bend.
    { t: 0.5, hip: [-0.32, 0.86], lean: [23, 0] },
    { t: 0.6, hip: [-0.32, 0.86], lean: [23, 0] },
  ],
}
