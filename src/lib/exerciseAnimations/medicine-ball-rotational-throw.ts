import type { ExerciseAnimation } from '../exerciseAnimation'

export const medicineBallRotationalThrow: ExerciseAnimation = {
  catalogId: 'medicine-ball-rotational-throw',
  frames: 72,
  props: [{ kind: 'wall', at: [-0.95, 0] }, { kind: 'ball' }],
  keys: [
    // Loaded over the back hip, chest turned away from the wall.
    {
      t: 0.0,
      hip: [0.1, 0.8],
      lean: [8, 4],
      twist: 45,
      feet: { L: [-0.26, 0.09], R: [0.3, 0.09] },
      hands: [0.26, 0.84],
      ball: [0.26, 0.84],
    },
    { t: 0.12 },
    // The hips drive forward and the chest follows into the release.
    {
      t: 0.32,
      hip: [-0.08, 0.84],
      lean: [6, 2],
      twist: -30,
      feet: { L: [-0.26, 0.09], R: [0.26, 0.16] },
      foot: { L: 0, R: 45 },
      hands: [-0.54, 1.1],
      ball: [-0.62, 1.1],
    },
    { t: 0.42, ball: [-0.84, 1.12] },
    // Catch the rebound and turn back.
    { t: 0.56, ball: [-0.6, 1.08] },
    {
      t: 0.86,
      hip: [0.1, 0.8],
      lean: [8, 4],
      twist: 45,
      feet: { L: [-0.26, 0.09], R: [0.3, 0.09] },
      foot: 0,
      hands: [0.26, 0.84],
      ball: [0.26, 0.84],
    },
  ],
}
