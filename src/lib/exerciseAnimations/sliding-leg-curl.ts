import type { ExerciseAnimation } from '../exerciseAnimation'

export const slidingLegCurl: ExerciseAnimation = {
  catalogId: 'sliding-leg-curl',
  frames: 72,
  keys: [
    {
      // Hips lifted in a bridge, the heels on towels with the legs straight.
      t: 0.0,
      hip: [-0.17, 0.4],
      lean: [165, -63],
      hands: [0.04, 0.05],
      feet: [0.57, 0.07],
      foot: 215,
      wrist: 180,
      legBend: 1,
    },
    // The heels slide in toward the hips while the bridge holds.
    { t: 0.45, feet: [0.12, 0.07] },
    { t: 0.55 },
  ],
}
