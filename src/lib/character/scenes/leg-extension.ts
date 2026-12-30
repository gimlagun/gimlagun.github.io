import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { animationOf, converted } from '../scene'

const mannequin = animationOf('leg-extension')
const [start, ...rest] = mannequin.keys

// Up under control, a squeeze with straight legs and a slower way down.
export const scene = converted(
  {
    ...mannequin,
    keys: [{ ...start, t: 0 }, ...rest.map((key, i) => ({ ...key, t: i === 0 ? 0.34 : 0.54 }))],
  },
  { camera: { yaw: 34, pitch: 10 }, still: 0.44, reps: 1, hints: { handsOut: 0.25 } },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'hip', on: 'legExtension' },
    { point: 'back', on: 'legExtension' },
  ],
  holds: holding('legExtension'),
}
