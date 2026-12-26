import type { ExerciseAnimation } from '../exerciseAnimation'

export const fistPushUp: ExerciseAnimation = {
  catalogId: 'fist-push-up',
  frames: 48,
  keys: [
    {
      // The push-up, with the wrists straight above the closed fists.
      t: 0.0,
      hip: [-0.198, 0.442],
      lean: [72.2, 0],
      hands: [-0.45, 0.07],
      feet: [0.593, 0.19],
      foot: 70,
      wrist: -90,
    },
    { t: 0.5, hip: [-0.229, 0.285], lean: [83.2, 0] },
    { t: 0.6, hip: [-0.229, 0.285], lean: [83.2, 0] },
  ],
}
