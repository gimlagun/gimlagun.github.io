import { add, lerp, type Body, type Side, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { dumbbellAt } from '../curls'
import { ease } from '../keys'
import { FEET } from '../overhead'
import { atSides, sides, squat, turned } from '../poses'
import { authored } from '../scene'

// Facing the viewer. The shoulders go straight up toward the ears and all the way down, and the straight
// arms hang from them. The head stays where it is.
const camera = { yaw: 24, pitch: 7 }
const [LOW, HIGH] = [-0.015, 0.085]
const lifted = (t: number) =>
  LOW +
  (HIGH - LOW) *
    ease(
      [
        [0.03, 0],
        [0.28, 1],
        [0.57, 1],
        [0.97, 0],
      ],
      t,
    )
// As far down as a straight arm goes.
const hands = sides((side): V3 => [0, -side * 0.275, -0.53])
const stand = turned({ ...squat({ on: FEET }), ...atSides(), hands }, 90, { handsOnChest: true })
const plain = authored(
  { handsOnChest: true, keys: [{ t: 0, ...stand }] },
  { camera, still: 0.44, reps: 1 },
)

function shrugged(body: Body, up: number): Body {
  const rise = (p: V3, share = 1): V3 => add(p, [0, 0, 1], up * share)
  const arm = (k: Side) => {
    const { root, mid, end, tip } = body.arms[k]
    return { root: rise(root), mid: rise(mid), end: rise(end), tip: rise(tip) }
  }
  // The shirt follows most of the way.
  return { ...body, neck: rise(body.neck, 0.75), arms: { L: arm('L'), R: arm('R') } }
}

export const scene = {
  ...plain,
  body: (t: number): Body => {
    const body = shrugged(plain.body(t), lifted(t))
    const gear = (['L', 'R'] as const).flatMap((k) =>
      dumbbellAt(camera, body, k, {
        grip: lerp(body.arms[k].end, body.arms[k].tip, 0.6),
        axis: body.chest.f,
      }),
    )
    return { ...body, gear }
  },
}

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: holding('dumbbellL', 'dumbbellR'),
}
