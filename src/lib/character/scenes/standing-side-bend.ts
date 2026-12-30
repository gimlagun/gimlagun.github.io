import { add, frameOf, HIP, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { feet, flat, kneesOver, spine, stance, turned, type Pose } from '../poses'
import { authored, heldDuring, type Part } from '../scene'
import { alive } from '../stretches'

// Facing the viewer with the right arm up, over to the left and held there. The hips go a little the
// other way and the free hand rests on the hip.
const on = stance({ width: 0.24, toesOut: 6 })
const both = { L: flat(on.L), R: flat(on.R) }

function bent(over: number): Pose {
  const [pelvis, chest] = [{ roll: 5 * over }, { roll: 34 * over }]
  const [low, high] = [frameOf(pelvis), frameOf(chest)]
  const y = 0.045 * over
  const reach = (side: 1 | -1) =>
    0.085 +
    Math.sqrt(0.826 ** 2 - (y + side * HIP - side * 0.12) ** 2) +
    side * HIP * Math.sin((5 * over * Math.PI) / 180) * -1
  const hip: V3 = [0, y, Math.min(reach(1), reach(-1))]
  const neck = add(hip, spine(pelvis, chest))
  const raised = add(
    add(add(neck, high.f, 0.03), high.l, -0.11 + 0.07 * over),
    high.u,
    0.525 - 0.015 * over,
  )
  const rest = add(add(add(hip, low.f, 0.02), low.l, 0.2 + 0.035 * over), low.u, 0.11)
  return {
    hip,
    pelvis,
    chest,
    face: { roll: 30 * over },
    ...feet(both),
    knees: kneesOver(hip, pelvis, both),
    hands: { L: rest, R: raised },
    elbows: { L: [0.5, -1, 0], R: add([0, 0, 0], high.l, -1) },
  }
}

const HOLD: Part = [0.38, 0.68]
export const scene = authored(
  {
    keys: dense(36, (t) =>
      turned(
        bent(
          alive(
            ease(
              [
                [0.05, 0],
                [0.35, 1],
                [0.7, 1],
                [0.97, 0],
              ],
              t,
            ),
            t,
            HOLD,
          ),
        ),
        90,
      ),
    ),
  },
  { camera: { yaw: 12, pitch: 7 }, still: 0.5, shows: 'right', parts: heldDuring(HOLD, 4) },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }, { point: 'handL', on: 'torso' }],
  holds: [],
}
