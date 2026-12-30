import type { SceneChecks } from '../checks/types'
import { animationOf, converted } from '../scene'

// The mannequin's reach, with the foot a little higher behind: its toes almost touched the floor.
const reach = animationOf('single-leg-reach')
const keys = reach.keys.map((key) =>
  key.t === 0.7
    ? { ...key, feet: { L: [0.5, 0.21], R: [0, 0.09] } satisfies (typeof key)['feet'] }
    : key,
)

export const scene = converted(
  { ...reach, keys },
  { camera: { yaw: 32, pitch: 9 }, still: 0.24, reps: 1, shows: 'right', hints: { handsOut: 0.2 } },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footR' }, { point: 'handL', on: 'torso' }, { point: 'handR', on: 'torso' }],
  holds: [],
}
