import type { ExerciseAnimation } from '../exerciseAnimation'

export const legCurl: ExerciseAnimation = {
  catalogId: 'leg-curl',
  frames: 60,
  props: [{ kind: 'bench', at: [0.2, 0.4], length: 0.9 }],
  keys: [
    // Lying face down, hands on the handles, legs straight under the pad.
    {
      t: 0.0,
      hip: [0, 0.55],
      lean: [90, 0],
      feet: [0.78, 0.52],
      hands: [-0.6, 0.52],
    },
    // Curl the heels toward the glutes.
    { t: 0.45, feet: [0.3, 0.95] },
    { t: 0.55, feet: [0.3, 0.95] },
  ],
}
