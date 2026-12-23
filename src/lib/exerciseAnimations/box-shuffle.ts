import type { ExerciseAnimation } from '../exerciseAnimation'

export const boxShuffle: ExerciseAnimation = {
  catalogId: 'box-shuffle',
  frames: 36,
  props: [{ kind: 'box', at: [-0.2, 0.125], height: 0.25, width: 0.5 }],
  keys: [
    // Left foot on the box, right foot on the floor behind it.
    {
      t: 0.0,
      hip: [-0.12, 0.88],
      lean: [10, 0],
      feet: { L: [-0.32, 0.34], R: [0.05, 0.09] },
      hands: [-0.35, 1.0],
      armBend: 1,
    },
    // Quick hop: the feet swap, both close to the box.
    {
      t: 0.25,
      hip: [-0.15, 0.98],
      feet: { L: [-0.1, 0.4], R: [-0.3, 0.4] },
      hands: [-0.3, 1.05],
    },
    // Right foot on the box, left foot on the floor behind it.
    {
      t: 0.5,
      hip: [-0.12, 0.88],
      feet: { L: [0.05, 0.09], R: [-0.32, 0.34] },
      hands: [-0.35, 1.0],
    },
    {
      t: 0.75,
      hip: [-0.15, 0.98],
      feet: { L: [-0.3, 0.4], R: [-0.1, 0.4] },
      hands: [-0.3, 1.05],
    },
  ],
}
