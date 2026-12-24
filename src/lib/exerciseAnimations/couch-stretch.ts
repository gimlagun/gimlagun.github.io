import type { ExerciseAnimation } from '../exerciseAnimation'

export const couchStretch: ExerciseAnimation = {
  catalogId: 'couch-stretch',
  frames: 120,
  props: [{ kind: 'wall', at: [0.78, 0] }],
  keys: [
    {
      // Back knee on the floor against the wall, shin up the wall, front foot forward.
      t: 0.0,
      hip: [0.4, 0.5],
      lean: [10, 0],
      feet: { L: [0.7, 0.55], R: [-0.3, 0.09] },
      // Toes point up the wall.
      foot: { L: -90, R: 0 },
      hands: [-0.1, 0.7],
    },
    { t: 0.5, hip: [0.35, 0.47], lean: [0, 0] },
    { t: 0.6, hip: [0.35, 0.47], lean: [0, 0] },
  ],
}
