import type { ExerciseAnimation } from '../exerciseAnimation'

export const walkingLunge: ExerciseAnimation = {
  catalogId: 'walking-lunge',
  frames: 72,
  keys: [
    // L is the front foot. A long stride puts the back knee under the hip at
    // the bottom. Descend into the lunge...
    {
      t: 0.0,
      foot: { L: 0, R: 70 },
      hip: [0, 0.78],
      lean: [6, 2],
      feet: { L: [-0.32, 0.09], R: [0.4, 0.19] },
    },
    { t: 0.16, hip: [0.04, 0.54], lean: [9, 3] },
    { t: 0.24, hip: [0.04, 0.5], lean: [9, 3] },
    // ...then rise as the back foot steps through and the front foot rolls
    // back under the body, so one foot is always on the floor.
    {
      t: 0.32,
      foot: { L: 0, R: 60 },
      hip: [0, 0.6],
      lean: [6, 2],
      feet: { L: [-0.2, 0.09], R: [0.3, 0.2] },
    },
    { t: 0.4, foot: { L: 0, R: 30 }, hip: [0, 0.69], feet: { L: [-0.02, 0.09], R: [0.06, 0.23] } },
    { t: 0.46, foot: { L: 0, R: 0 }, hip: [0, 0.75], feet: { L: [0.18, 0.09], R: [-0.2, 0.17] } },
    {
      t: 0.5,
      foot: { L: 70, R: 0 },
      hip: [0, 0.78],
      lean: [6, 2],
      feet: { L: [0.4, 0.19], R: [-0.32, 0.09] },
    },
    // The same step mirrored for the other side.
    { t: 0.66, hip: [0.04, 0.54], lean: [9, 3] },
    { t: 0.74, hip: [0.04, 0.5], lean: [9, 3] },
    {
      t: 0.82,
      foot: { L: 60, R: 0 },
      hip: [0, 0.6],
      lean: [6, 2],
      feet: { L: [0.3, 0.2], R: [-0.2, 0.09] },
    },
    { t: 0.9, foot: { L: 30, R: 0 }, hip: [0, 0.69], feet: { L: [0.06, 0.23], R: [-0.02, 0.09] } },
    { t: 0.96, foot: { L: 0, R: 0 }, hip: [0, 0.75], feet: { L: [-0.2, 0.17], R: [0.18, 0.09] } },
  ],
}
