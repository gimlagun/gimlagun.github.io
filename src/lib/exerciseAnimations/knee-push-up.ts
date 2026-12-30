import type { ExerciseAnimation } from '../exerciseAnimation'

export const kneePushUp: ExerciseAnimation = {
  catalogId: 'knee-push-up',
  frames: 48,
  keys: [
    {
      // Top: straight arms and one line from the shoulders to the knees, which stay on the floor.
      t: 0.0,
      hip: [-0.324, 0.294],
      lean: [54.1, 0],
      hands: [-0.66, 0.06],
      feet: [0.43, 0.09],
      foot: 180,
      wrist: 0,
    },
    { t: 0.5, hip: [-0.385, 0.169], lean: [74.2, 0] },
    { t: 0.6, hip: [-0.385, 0.169], lean: [74.2, 0] },
  ],
}
