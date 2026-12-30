import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { HIP, lerp, RAD, sub, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import { sides } from '../poses'
import { authored, heldDuring, type Part } from '../scene'
import { breath, headFollows, stretched } from '../stretches'

// From hands and knees the hips sit back to the heels and the chest sinks between the knees, over hands that
// stay where they are. Big toes together, forehead on the floor, and the back rises with each breath.
const [KNEE, WIDE, FLOOR] = [0.05, 0.24, 0.06]
const HANDS = KNEE - 0.615
/** The thigh, seen from the side. */
const THIGH = Math.sqrt(MANNEQUIN.thigh ** 2 - (WIDE - HIP) ** 2)
const SHIN = Math.sqrt(MANNEQUIN.shin ** 2 - (WIDE - 0.07) ** 2 - 0.02 ** 2)
const foot = (side: number): V3 => [KNEE + SHIN, side * 0.07, 0.04]

const HOLD: Part = [0.34, 0.8]
export const scene = headFollows(
  authored(
    {
      fingers: [-1, 0, 0],
      keys: dense(36, (t) => {
        const back = stretched(t, [0.3, 0.82])
        const breathing = breath(t, ...HOLD)
        const angle = (4 + 61 * back) * RAD
        const hip: V3 = [KNEE + THIGH * Math.sin(angle), 0, FLOOR + THIGH * Math.cos(angle)]
        return {
          hip,
          pelvis: { pitch: 78 + 16 * back - 4 * breathing },
          chest: { pitch: 80 + 20 * back + 4 * breathing },
          face: { pitch: 74 + 28 * back },
          feet: sides(foot),
          toes: sides((side) => [1, side * -0.3, 0]),
          instep: [0, 0, -1],
          knees: sides((side) =>
            sub([KNEE, side * WIDE, FLOOR], lerp([hip[0], side * HIP, hip[2]], foot(side), 0.5)),
          ),
          hands: sides((side) => [HANDS, side * 0.2, 0.045]),
          elbows: sides((side) => [0.4, side, 0.3]),
        }
      }),
    },
    { camera: { yaw: 16, pitch: 18 }, still: 0.55, parts: heldDuring(HOLD, 8) },
  ),
)

export const checks: SceneChecks = {
  planted: [
    { point: 'handL' },
    { point: 'handR' },
    { point: 'kneeL' },
    { point: 'kneeR' },
    { point: 'ankleL' },
    { point: 'ankleR' },
    { point: 'head', from: 0.34, to: 0.8 },
  ],
  holds: [],
}
