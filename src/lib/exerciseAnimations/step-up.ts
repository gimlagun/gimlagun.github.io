import type { ExerciseAnimation } from '../exerciseAnimation'

export const stepUp: ExerciseAnimation = {
  catalogId: 'step-up',
  frames: 72,
  props: [{ kind: 'box', at: [-0.55, 0], height: 0.4 }],
  keys: [
    {
      t: 0.0,
      hip: [0, 0.92],
      lean: [0, 0],
      feet: { L: [0, 0.09], R: [0, 0.09] },
      hands: [0.02, 0.86],
    },
    {
      t: 0.15,
      hip: [0.05, 0.82],
      lean: [12, 0],
      feet: { L: [-0.45, 0.42], R: [0, 0.09] },
      hands: [-0.05, 0.95],
    },
    {
      t: 0.35,
      hip: [-0.3, 1.2],
      lean: [8, 0],
      feet: { L: [-0.55, 0.42], R: [-0.25, 0.42] },
      hands: [-0.25, 1.14],
    },
    {
      t: 0.5,
      hip: [-0.52, 1.25],
      lean: [0, 0],
      feet: { L: [-0.55, 0.42], R: [-0.5, 0.42] },
      hands: [-0.47, 1.26],
    },
    { t: 0.62, hip: [-0.52, 1.25], lean: [0, 0] },
    { t: 0.8, hip: [-0.1, 0.9], feet: { L: [0, 0.09], R: [0, 0.09] }, hands: [0.02, 0.86] },
  ],
}
