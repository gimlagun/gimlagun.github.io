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
      feet: { L: [0.5, 0.09], R: [0.42, 0.09] },
      foot: 180,
      legBend: 1,
      hands: [-0.3, 1.1],
      bar: [-0.3, 1.1],
      armBend: -1,
    },
    { t: 0.45, hands: [-0.58, 0.84], bar: [-0.58, 0.84] },
    { t: 0.55, hands: [-0.58, 0.84], bar: [-0.58, 0.84] },
  ],
}
