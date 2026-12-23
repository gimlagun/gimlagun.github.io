import type { ExerciseAnimation } from '../exerciseAnimation'

export const calfStretch: ExerciseAnimation = {
  catalogId: 'calf-stretch',
  frames: 120,
  props: [{ kind: 'wall', at: [-0.55, 0] }],
  keys: [
    {
      t: 0.0,
      hip: [0.15, 0.85],
      lean: [12, 0],
      feet: { L: [-0.22, 0.09], R: [0.42, 0.09] },
      hands: [-0.45, 1.15],
    },
    { t: 0.45, hip: [0.02, 0.8], lean: [16, 0], hands: [-0.45, 1.1] },
    { t: 0.6, hip: [0.02, 0.8], lean: [16, 0], hands: [-0.45, 1.1] },
  ],
}
