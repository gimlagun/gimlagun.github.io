import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { animationOf, converted } from '../scene'

export const scene = converted(animationOf('leg-press'), {
  camera: { yaw: 34, pitch: 12 },
  still: 0.02,
  reps: 1,
  hints: { feetOut: 0.14, kneesOut: 0.17, handsOut: 0.25 },
})

export const checks: SceneChecks = {
  planted: [
    { point: 'hip', on: 'legPress' },
    { point: 'back', on: 'legPress' },
  ],
  holds: holding('legPress'),
}
