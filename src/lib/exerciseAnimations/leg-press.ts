import type { ExerciseAnimation } from '../exerciseAnimation'

export const legPress: ExerciseAnimation = {
  catalogId: 'leg-press',
  frames: 60,
  props: [{ kind: 'legPress', at: [0, 0.36] }],
  keys: [
    {
      t: 0.0,
      hip: [0, 0.42],
      lean: [-28, 4],
      hands: [0.05, 0.4],
      feet: [-0.52, 0.5],
      legBend: -1,
      foot: -90,
    },
    { t: 0.45, feet: [-0.8, 0.56] },
    { t: 0.55, feet: [-0.8, 0.56] },
  ],
}
