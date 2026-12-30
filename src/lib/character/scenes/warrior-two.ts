import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, frameOf, HIP, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { feet, flat, kneesOver } from '../poses'
import { authored, heldDuring, type Part } from '../scene'
import { alive } from '../stretches'

// The chest faces the viewer. The right foot points to the left of the picture and the left one to the viewer, a
// little in, with its arch in line with the front heel. The hips sink along the circle of the straight back leg
// until the front knee is over its ankle, and the eyes go over the front hand.
const on = {
  R: flat({ ball: [-0.575, 0, 0], toward: 0 }),
  L: flat({ ball: [0.65, -0.055, 0], toward: 78 }),
}
const LEG = MANNEQUIN.thigh + MANNEQUIN.shin - 0.004

const HOLD: Part = [0.32, 0.74]
export const scene = authored(
  {
    handsOnChest: true,
    keys: dense(40, (t) => {
      const down = alive(
        ease(
          [
            [0.04, 0],
            [0.3, 1],
            [0.76, 1],
            [0.98, 0],
          ],
          t,
        ),
        t,
        HOLD,
        0.1,
      )
      const pelvis = { yaw: 84 - 10 * down }
      const x = 0.09 * (1 - down)
      const root = add([x, 0.01, 0], frameOf(pelvis).l, HIP)
      const [ax, ay, az] = on.L.ankle
      const hip: V3 = [
        x,
        0.01,
        az + Math.sqrt(LEG ** 2 - (root[0] - ax) ** 2 - (root[1] - ay) ** 2),
      ]
      return {
        hip,
        pelvis,
        chest: { yaw: 86 },
        face: { yaw: 86 - 68 * down },
        ...feet(on),
        knees: kneesOver(hip, pelvis, on),
        hands: { L: [0, 0.69, 0], R: [0, -0.69, 0] },
        elbows: { L: [0, 1, -0.4], R: [0, 1, -0.4] },
      }
    }),
  },
  { camera: { yaw: 18, pitch: 10 }, still: 0.5, shows: 'right', parts: heldDuring(HOLD, 4) },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [],
}
