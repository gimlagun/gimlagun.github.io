import { add, lerp, type Body, type Gear, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { besideArm, seated, sides, SPINE } from '../poses'
import { elbowsBack, hangs, onTrunk, rowed } from '../rows'
import { authored } from '../scene'

// The chest stays on its pad. Two levers that turn low in front of the seat bring the handles beside
// the ribs.
const CAMERA = { yaw: 32, pitch: 10 }
const SEAT = 0.42
const body = seated({ height: SEAT, width: 0.26 })
const neck = add(body.hip, [0, 0, 1], SPINE)
const [OUT, DROP] = [0.23, 0.17]
const low: V3 = [neck[0] - hangs(OUT, DROP), 0, neck[2] - DROP]
const high = onTrunk(neck, body.chest, { forward: 0.07, down: 0.2, out: 0 })
/** The levers turn here: as far from the handles at both ends of their way. */
const PIVOT = 0.1
const pivotX =
  (low[0] ** 2 - high[0] ** 2 + (low[2] - PIVOT) ** 2 - (high[2] - PIVOT) ** 2) /
  (2 * (low[0] - high[0]))
const radius = Math.hypot(low[0] - pivotX, low[2] - PIVOT)
const angle = ([x, , z]: V3) => Math.atan2(x - pivotX, z - PIVOT)

const rod = (a: V3, b: V3, r = 0.024): Extract<Gear, { kind: 'rod' }> => ({
  kind: 'rod',
  a,
  b,
  r,
  tone: 'light',
  name: 'machine',
})
const COLUMN = -0.78
const frame: Gear[] = [
  rod([COLUMN, 0, 0.03], [0.16, 0, 0.03], 0.03),
  rod([0, 0, 0], [0, 0, SEAT - 0.06], 0.028),
  { kind: 'box', min: [-0.14, -0.16, SEAT - 0.07], max: [0.17, 0.16, SEAT], back: 3, name: 'seat' },
  // The chest pad on its post.
  {
    kind: 'slab',
    a: [-0.158, 0, neck[2] - 0.08],
    b: [-0.158, 0, neck[2] - 0.3],
    across: [0, 1, 0],
    wide: 0.24,
    thick: 0.07,
    back: 0.05,
    name: 'pad',
  },
  rod([-0.2, 0, neck[2] - 0.2], [-0.24, 0, 0.03], 0.02),
  // The weights.
  {
    kind: 'box',
    min: [COLUMN - 0.07, -0.13, 0],
    max: [COLUMN + 0.07, 0.13, 0.62],
    name: 'weights',
  },
  rod([pivotX, -0.3, PIVOT], [pivotX, 0.3, PIVOT], 0.022),
]
const levers = ({ arms }: Pick<Body, 'arms'>): Gear[] =>
  (['L', 'R'] as const).flatMap((k) => {
    const hand = lerp(arms[k].end, arms[k].tip, 0.5)
    const y = Math.sign(hand[1]) * 0.3
    const lever = rod([pivotX, y, PIVOT], [hand[0], y, hand[2]], 0.018)
    const { back = 0 } = besideArm(lever, arms[k], CAMERA)
    return [
      // The far one stays behind its hand and the far leg.
      k === 'R' ? { ...lever, back: back + 0.12 } : lever,
      besideArm(
        {
          kind: 'rod',
          a: [hand[0], hand[1] - 0.07, hand[2]],
          b: [hand[0], hand[1] + 0.07, hand[2]],
          r: 0.018,
          name: 'handles',
        },
        arms[k],
        CAMERA,
      ),
    ]
  })

const movement: Movement = {
  grips: true,
  keys: dense(36, (t) => {
    const turn = angle(low) + (angle(high) - angle(low)) * rowed(t)
    const [x, z] = [pivotX + radius * Math.sin(turn), PIVOT + radius * Math.cos(turn)]
    return {
      ...body,
      hands: sides((side) => [x, side * OUT, z]),
      elbows: elbowsBack(body.chest, 0.4),
    }
  }),
  gear: (now) => [...frame, ...levers(now)],
}

export const scene = authored(movement, { camera: CAMERA, still: 0.42, reps: 1 })

export const checks: SceneChecks = {
  planted: [{ point: 'hip', on: 'seat' }, { point: 'footL' }, { point: 'footR' }],
  holds: holding('handles'),
}
