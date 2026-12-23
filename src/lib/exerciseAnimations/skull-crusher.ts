import type { ExerciseAnimation } from '../exerciseAnimation'

export const skullCrusher: ExerciseAnimation = {
  catalogId: 'skull-crusher',
  frames: 48,
  props: [{ kind: 'bench', at: [0.12, 0.45] }],
  keys: [
    {
      t: 0.0,
      hip: [0.12, 0.55],
      lean: [80, 5],
      feet: [0.2, 0.09],
      hands: [-0.3, 1.1],
      bar: [-0.3, 1.1],
      armBend: -1,
    },
    { t: 0.45, hands: [-0.52, 0.75], bar: [-0.52, 0.75] },
    { t: 0.55, hands: [-0.52, 0.75], bar: [-0.52, 0.75] },
  ],
}
