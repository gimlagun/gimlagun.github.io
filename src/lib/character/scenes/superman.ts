import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { faceDown } from '../poses'
import { authored } from '../scene'

/** A few centimeters are enough: higher pinches the lower back. */
const UP = 0.75
const movement: Movement = {
  fingers: [-1, 0, 0],
  keys: dense(32, (t) =>
    faceDown(
      ease(
        [
          [0.05, 0],
          [0.35, UP],
          [0.55, UP],
          [0.95, 0],
        ],
        t,
      ),
    ),
  ),
}

export const scene = authored(movement, { camera: { yaw: 28, pitch: 24 }, still: 0.45, reps: 1 })

export const checks: SceneChecks = { planted: [{ point: 'hip' }], holds: [] }
