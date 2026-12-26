import type { ExerciseAnimation } from '../exerciseAnimation'

export const birdDog: ExerciseAnimation = {
  catalogId: 'bird-dog',
  frames: 72,
  keys: [
    {
      // On all fours: hands under the shoulders, knees under the hips.
      t: 0.0,
      hip: [0, 0.47],
      lean: [74, 8],
      hands: [-0.45, 0.06],
      feet: [0.42, 0.06],
      foot: 180,
      wrist: 0,
    },
    // The right arm and left leg reach out level with the back, then hold.
    {
      t: 0.38,
      hands: { L: [-0.45, 0.06], R: [-0.98, 0.62] },
      feet: { L: [0.827, 0.5], R: [0.42, 0.06] },
      foot: { L: 110, R: 180 },
    },
    { t: 0.6 },
  ],
}
