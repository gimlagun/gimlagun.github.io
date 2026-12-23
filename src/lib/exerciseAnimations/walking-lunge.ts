import type { ExerciseAnimation } from '../exerciseAnimation'

export const walkingLunge: ExerciseAnimation = {
  catalogId: 'walking-lunge',
  frames: 72,
  keys: [
    // L is the front foot. Descend into the lunge...
    { t: 0.0, hip: [0, 0.8], lean: [6, 2], feet: { L: [-0.28, 0.09], R: [0.32, 0.09] } },
    { t: 0.16, hip: [-0.04, 0.54], lean: [9, 3] },
    { t: 0.24, hip: [-0.04, 0.52], lean: [9, 3] },
    // ...then rise as the back foot steps through and the front foot rolls
    // back under the body, so one foot is always on the floor.
    { t: 0.32, hip: [0, 0.6], lean: [6, 2], feet: { L: [-0.18, 0.09], R: [0.24, 0.14] } },
    { t: 0.4, hip: [0, 0.69], feet: { L: [-0.02, 0.09], R: [0.06, 0.23] } },
    { t: 0.46, hip: [0, 0.76], feet: { L: [0.16, 0.09], R: [-0.18, 0.17] } },
    { t: 0.5, hip: [0, 0.8], lean: [6, 2], feet: { L: [0.32, 0.09], R: [-0.28, 0.09] } },
    // The same step mirrored for the other side.
    { t: 0.66, hip: [-0.04, 0.54], lean: [9, 3] },
    { t: 0.74, hip: [-0.04, 0.52], lean: [9, 3] },
    { t: 0.82, hip: [0, 0.6], lean: [6, 2], feet: { L: [0.24, 0.14], R: [-0.18, 0.09] } },
    { t: 0.9, hip: [0, 0.69], feet: { L: [0.06, 0.23], R: [-0.02, 0.09] } },
    { t: 0.96, hip: [0, 0.76], feet: { L: [-0.18, 0.17], R: [0.16, 0.09] } },
  ],
}
