import type { SceneChecks } from '../checks/types'
import { hollow } from '../core'
import { dense } from '../keys'
import { authored, heldDuring } from '../scene'
import { breathing, heldUp } from '../supports'

// From lying flat into the bowl once, a long hold with two breaths, and down again. The lower back
// never leaves the floor.
export const scene = authored(
  {
    keys: dense(48, (t) =>
      hollow([0, 0, 0.118], { lift: heldUp(t), breath: 1.6 * breathing(t) * heldUp(t) }),
    ),
  },
  { camera: { yaw: 24, pitch: 21 }, still: 0.5, parts: heldDuring([0.25, 0.75], 4) },
)

export const checks: SceneChecks = { planted: [{ point: 'hip' }, { point: 'back' }], holds: [] }
