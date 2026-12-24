import type { ExerciseAnimation } from '../exerciseAnimation'

export const wallChestStretch: ExerciseAnimation = {
  catalogId: 'wall-chest-stretch',
  frames: 90,
  // The wall is behind: the figure faces -x.
  props: [{ kind: 'wall', at: [0.33, 0] }],
  keys: [
    {
      // Near forearm upright on the wall, the other arm at rest.
      t: 0.0,
      hip: [0.05, 0.92],
      lean: [0, 0],
      feet: { L: [0.1, 0.09], R: [0, 0.09] },
      // The wall hand never moves; the body turns away from it.
      hands: { L: [0.284, 1.61], R: [0.05, 0.85] },
      armBend: -1,
    },
    // Step the other foot forward and turn the chest away until the elbow is
    // level with the shoulder. Then hold.
    {
      t: 0.4,
      hip: [0.05, 0.89],
      twist: -28,
      feet: { L: [0.1, 0.09], R: [-0.32, 0.09] },
      hands: { L: [0.284, 1.61], R: [0.09, 0.82] },
    },
    { t: 0.8 },
  ],
}
