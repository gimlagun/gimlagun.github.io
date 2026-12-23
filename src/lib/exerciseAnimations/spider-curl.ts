import type { ExerciseAnimation } from '../exerciseAnimation'

export const spiderCurl: ExerciseAnimation = {
  catalogId: 'spider-curl',
  frames: 48,
  props: [{ kind: 'bench', at: [0.0, 0.62], angle: 50, length: 0.5 }],
  keys: [
    // Chest on the incline bench, arms hanging vertically in front of it
    {
      t: 0.0,
      hip: [0.12, 0.8],
      lean: [35, 15],
      feet: [0.05, 0.09],
      hands: [-0.55, 0.65],
      bar: [-0.55, 0.65],
    },
    // Curl with the upper arms vertical
    { t: 0.45, hands: [-0.5, 0.95], bar: [-0.5, 0.95] },
    { t: 0.55, hands: [-0.5, 0.95], bar: [-0.5, 0.95] },
  ],
}
