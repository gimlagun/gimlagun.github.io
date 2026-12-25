import type { ExerciseAnimation, ExerciseAnimationKey } from '../exerciseAnimation'
import { running } from './running'
import { sprint } from './sprint'

const FAST_FRAMES = 14
const JOG_FRAMES = 22
const FAST_STRIDES = 4
const JOG_STRIDES = 3
const FRAMES = FAST_FRAMES * FAST_STRIDES + JOG_FRAMES * JOG_STRIDES

/** One stride cycle placed at a frame of the loop. */
const stride = (source: ExerciseAnimation, start: number, length: number): ExerciseAnimationKey[] =>
  source.keys.map((key) => ({ ...key, t: (start + key.t * length) / FRAMES }))

// A few fast strides, then a few easy ones.
export const runningIntervals: ExerciseAnimation = {
  catalogId: 'running-intervals',
  frames: FRAMES,
  keys: [
    ...Array.from({ length: FAST_STRIDES }, (_, index) =>
      stride(sprint, index * FAST_FRAMES, FAST_FRAMES),
    ).flat(),
    ...Array.from({ length: JOG_STRIDES }, (_, index) =>
      stride(running, FAST_FRAMES * FAST_STRIDES + index * JOG_FRAMES, JOG_FRAMES),
    ).flat(),
  ],
}
