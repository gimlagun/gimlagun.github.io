import type { ExerciseAnimation } from '../exerciseAnimation'

// On a bench at 0.45: the near knee and the far hand hold the body, the far leg stays stretched back.
export const birdDogRow: ExerciseAnimation = {
  catalogId: 'bird-dog-row',
  frames: 72,
  load: 'dumbbell-end',
  loadSide: 'L',
  props: [{ kind: 'bench', at: [0.24, 0.45] }],
  keys: [
    {
      t: 0,
      hip: [0, 0.92],
      lean: [76, 6],
      feet: { L: [0.42, 0.51], R: [0.827, 0.95] },
      hands: { L: [-0.45, 0.5], R: [-0.45, 0.51] },
      foot: { L: 180, R: 110 },
      wrist: { L: 'follow', R: 0 },
    },
    { t: 0.45, hands: { L: [-0.16, 0.83], R: [-0.45, 0.51] } },
    { t: 0.55, hands: { L: [-0.16, 0.83], R: [-0.45, 0.51] } },
  ],
}
