import type { ExerciseAnimation } from '../exerciseAnimation'

export const inclineDumbbellCurl: ExerciseAnimation = {
  catalogId: 'incline-dumbbell-curl',
  frames: 48,
  load: 'dumbbell',
  props: [{ kind: 'bench', at: [0.27, 0.45], angle: -55, length: 0.9 }],
  keys: [
    // Reclined on the incline bench, arms hanging straight down behind the torso
    {
      t: 0.0,
      hip: [0.22, 0.56],
      lean: [-33, 0],
      feet: { L: [-0.25, 0.09], R: [-0.25, 0.09] },
      hands: [0.22, 0.52],
    },
    // Curl up, upper arms staying back
    { t: 0.45, hands: [0.05, 0.9] },
    { t: 0.55, hands: [0.05, 0.9] },
  ],
}
