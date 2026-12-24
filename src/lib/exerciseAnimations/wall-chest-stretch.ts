import type { ExerciseAnimation } from '../exerciseAnimation'

export const wallChestStretch: ExerciseAnimation = {
  catalogId: 'wall-chest-stretch',
  frames: 60,
  props: [{ kind: 'wall', at: [-0.48, 0] }],
  keys: [
    {
      // Standing beside the wall, hand on it behind the shoulder.
      t: 0.0,
      hip: [0.02, 0.92],
      feet: { L: [0.1, 0.09], R: [-0.05, 0.09] },
      hands: [-0.46, 1.4],
      armBend: -1,
      wrist: -90,
    },
    // Step forward and turn the chest away to open it.
    {
      t: 0.5,
      hip: [0.07, 0.9],
      lean: [3, 3],
      twist: 25,
      feet: { L: [0.3, 0.09], R: [-0.05, 0.09] },
    },
    {
      t: 0.8,
      hip: [0.07, 0.9],
      lean: [3, 3],
      twist: 25,
      feet: { L: [0.3, 0.09], R: [-0.05, 0.09] },
    },
  ],
}
