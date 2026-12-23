import type { ExerciseAnimation } from '../exerciseAnimation'

export const bikeSprints: ExerciseAnimation = {
  catalogId: 'bike-sprints',
  frames: 12,
  props: [{ kind: 'bike' }],
  keys: [
    {
      t: 0.0,
      hip: [0.2, 0.55],
      lean: [55, 5],
      hands: [-0.3, 0.6],
      feet: { L: [0.22, 0.43], R: [0.22, 0.09] },
    },
    { t: 0.25, feet: { L: [0.05, 0.26], R: [0.39, 0.26] } },
    { t: 0.5, feet: { L: [0.22, 0.09], R: [0.22, 0.43] } },
    { t: 0.75, feet: { L: [0.39, 0.26], R: [0.05, 0.26] } },
  ],
}
