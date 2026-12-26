import type { ExerciseAnimation } from '../exerciseAnimation'

export const plankShoulderTap: ExerciseAnimation = {
  catalogId: 'plank-shoulder-tap',
  frames: 120,
  keys: [
    {
      // High plank with straight arms; the hips stay still throughout.
      t: 0.0,
      hip: [-0.184, 0.452],
      lean: [71.5, 0],
      hands: [-0.62, 0.06],
      feet: { L: [0.6, 0.19], R: [0.6, 0.19] },
      foot: 70,
      wrist: 0,
    },
    // The left hand comes up to the right shoulder.
    { t: 0.2, hands: { L: [-0.7, 0.5], R: [-0.62, 0.06] }, wrist: { L: 200, R: 0 } },
    { t: 0.3 },
    { t: 0.5, hands: [-0.62, 0.06], wrist: 0 },
    // Then the right hand to the left shoulder.
    { t: 0.7, hands: { L: [-0.62, 0.06], R: [-0.7, 0.5] }, wrist: { L: 0, R: 200 } },
    { t: 0.8 },
  ],
}
