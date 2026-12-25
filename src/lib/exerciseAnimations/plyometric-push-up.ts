import type { ExerciseAnimation } from '../exerciseAnimation'

export const plyometricPushUp: ExerciseAnimation = {
  catalogId: 'plyometric-push-up',
  frames: 54,
  keys: [
    // Top of a push-up, the body in one line.
    {
      t: 0.0,
      hip: [-0.198, 0.428],
      lean: [73.2, 0],
      hands: [-0.45, 0.06],
      feet: [0.593, 0.19],
      foot: 70,
      wrist: 0,
    },
    { t: 0.36, hip: [-0.229, 0.279], lean: [83.8, 0] },
    // Explode: the arms straighten...
    { t: 0.48, hip: [-0.198, 0.428], lean: [73.2, 0] },
    // ...and the hands leave the floor.
    { t: 0.58, hip: [-0.176, 0.485], lean: [68.5, 0], hands: [-0.47, 0.17] },
    // Land with soft elbows.
    { t: 0.68, hip: [-0.21, 0.38], lean: [76.5, 0], hands: [-0.45, 0.06] },
    { t: 0.8, hip: [-0.198, 0.428], lean: [73.2, 0] },
  ],
}
