import type { ExerciseAnimation } from '../exerciseAnimation'

export const bikeSprints: ExerciseAnimation = {
  catalogId: 'bike-sprints',
  frames: 12,
  props: [{ kind: 'bike' }],
  keys: [
    {
      t: 0.0,
      foot: { L: 27, R: 10 },
      hip: [0.2, 0.55],
      lean: [55, 5],
      hands: [-0.3, 0.6],
      feet: { L: [0.22, 0.43], R: [0.22, 0.09] },
    },
    { t: 0.25, foot: { L: 0, R: 45 }, feet: { L: [0.05, 0.26], R: [0.39, 0.26] } },
    { t: 0.5, foot: { L: 10, R: 27 }, feet: { L: [0.22, 0.09], R: [0.22, 0.43] } },
    { t: 0.75, foot: { L: 45, R: 0 }, feet: { L: [0.39, 0.26], R: [0.05, 0.26] } },
  ],
}
