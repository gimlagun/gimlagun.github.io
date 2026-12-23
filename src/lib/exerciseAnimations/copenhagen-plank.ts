import type { ExerciseAnimation } from '../exerciseAnimation'

export const copenhagenPlank: ExerciseAnimation = {
  catalogId: 'copenhagen-plank',
  frames: 96,
  props: [{ kind: 'bench', at: [0.6, 0.42], length: 0.4 }],
  keys: [
    {
      t: 0.0,
      hip: [0.05, 0.38],
      lean: [60, 10],
      hands: { L: [-0.42, 0.06], R: [0.02, 0.95] },
      feet: { L: [0.15, 0.09], R: [0.55, 0.45] },
    },
    { t: 0.4, hip: [0.05, 0.4], lean: [58, 10] },
    { t: 0.55, hip: [0.05, 0.4], lean: [58, 10] },
  ],
}
