import type { ExerciseAnimation, ExerciseAnimationKey } from '../exerciseAnimation'
import { sprint } from './sprint'

const STRIDE_FRAMES = 14
const STRIDES = 5
const RUN = STRIDE_FRAMES * STRIDES
const FRAMES = RUN + 30

// Sprint to the line, brake low over the planted foot and push off again.
export const shuttleRun: ExerciseAnimation = {
  catalogId: 'shuttle-run',
  frames: FRAMES,
  keys: [
    ...Array.from({ length: STRIDES }, (_, index) =>
      sprint.keys.map((key): ExerciseAnimationKey => ({
        ...key,
        t: (index + key.t) * (STRIDE_FRAMES / FRAMES),
      })),
    ).flat(),
    // Short braking step, the trunk upright.
    {
      t: (RUN + 2) / FRAMES,
      hip: [0.04, 0.84],
      lean: [2, 2],
      hands: { L: [-0.2, 1.1], R: [0.0, 1.0] },
      feet: { L: [-0.3, 0.09], R: [0.26, 0.22] },
      foot: { L: 0, R: 40 },
    },
    // Low over both feet, the lead foot planted and one hand near the line.
    {
      t: (RUN + 11) / FRAMES,
      hip: [0.06, 0.56],
      lean: [42, 8],
      hands: { L: [-0.34, 0.42], R: [0.1, 0.72] },
      feet: { L: [-0.34, 0.09], R: [0.3, 0.16] },
    },
    { t: (RUN + 16) / FRAMES },
    // Drive out of the turn.
    {
      t: (RUN + 24) / FRAMES,
      hip: [0.02, 0.8],
      lean: [28, 4],
      hands: { L: [0.1, 0.9], R: [-0.2, 1.1] },
      feet: { L: [-0.24, 0.09], R: [0.36, 0.2] },
      foot: { L: 0, R: 55 },
    },
  ],
}
