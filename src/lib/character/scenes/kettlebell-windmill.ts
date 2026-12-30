import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, bend, cross, dot, frameOf, HIP, lerp, SHOULDER, sub, unit, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { kettlebell } from '../equipment/weights'
import { dense, ease } from '../keys'
import { layers, palm } from '../overhead'
import type { Movement } from '../perform'
import { feet, flat, SPINE, type Pose } from '../poses'
import { authored, type CharacterScene } from '../scene'

// The bell in the left hand. Both feet point to the left of the picture, 45 degrees away from the bell,
// and the chest looks halfway to the viewer. The hips go back under the bell onto the straight left leg,
// the long back tips over the front leg and opens to the viewer, and the bell stays above its shoulder.
const both = {
  L: flat({ ball: [0.04, -0.13, 0], toward: 0 }),
  R: flat({ ball: [-0.23, 0.13, 0], toward: 0 }),
}
const LEG = MANNEQUIN.thigh + MANNEQUIN.shin - 0.002
const ARM = MANNEQUIN.upperArm + MANNEQUIN.forearm - 0.004
const LEAN = 66
const camera = { yaw: 30, pitch: 12 }

/** The palm on a leg from hip to knee to ankle, as far down as the straight arm reaches: on the front of
 * the thigh while standing, and from there round to the inside of the shin. */
function onLeg(shoulder: V3, [hip, knee, ankle]: readonly [V3, V3, V3], down: number): V3 {
  const way = unit(lerp([-1, 0, 0], [0.1, -1, 0], down))
  const at = (share: number) =>
    add(
      share < 1 ? lerp(hip, knee, share) : lerp(knee, ankle, share - 1),
      way,
      0.128 - 0.04 * Math.min(1, share),
    )
  let [from, to] = [0, 2]
  for (let i = 0; i < 24; i += 1) {
    const middle = (from + to) / 2
    if (Math.hypot(...sub(at(middle), shoulder)) > ARM) to = middle
    else from = middle
  }
  return at(from)
}

function pose(down: number): Pose {
  const lean = LEAN * down
  const pelvis = { pitch: lean, twist: 25 + 20 * down }
  const chest = { pitch: lean, twist: 45 + 45 * down }
  const [low, high] = [frameOf(pelvis), frameOf(chest)]
  const [x, y] = [0.005 + 0.2 * down, -0.02 - 0.06 * down]
  const root = (side: 1 | -1, z = 0): V3 => add([x, y, z], low.l, side * HIP)
  const reach = (side: 1 | -1, [ax, ay, az]: V3) => {
    const [rx, ry, rz] = root(side)
    return az + Math.sqrt(LEG ** 2 - (rx - ax) ** 2 - (ry - ay) ** 2) - rz
  }
  const hip: V3 = [x, y, Math.min(reach(1, both.L.ankle), reach(-1, both.R.ankle))]
  const front = root(-1, hip[2])
  const { mid: knee } = bend(front, both.R.ankle, MANNEQUIN.thigh, MANNEQUIN.shin, [-1, 0, 0])
  const neck = add(hip, high.u, SPINE)
  const hand = onLeg(add(neck, high.l, -SHOULDER), [front, knee, both.R.ankle], down)
  return {
    hip,
    pelvis,
    chest,
    ...feet(both),
    knees: [-1, 0, 0],
    hands: { L: [0, 0, 0], R: hand },
    elbows: { L: [0, -1, 0], R: [1, 0.4, 0] },
  }
}

const movement: Movement = {
  overhead: 'L',
  keys: dense(40, (t) =>
    pose(
      ease(
        [
          [0.04, 0],
          [0.46, 1],
          [0.55, 1],
          [0.95, 0],
        ],
        t,
      ),
    ),
  ),
}

/** From the grip to the bell, on the back of the forearm. */
const REST = unit([0.75, 0.45, -0.5])
const ACROSS = unit(cross(REST, [0, 0, 1]))
const { inHand } = layers(camera)
const moved = authored(movement, { camera, still: 0.5, reps: 1, shows: 'left' })

export const scene: CharacterScene = {
  ...moved,
  body: (t) => {
    const body = moved.body(t)
    const grip = palm(body, 'L')
    // The eyes stay on the bell, as far as the neck turns.
    const f = unit(lerp(body.chest.f, unit(sub(grip, body.head)), 0.62))
    const crown = add(body.chest.u, body.chest.f, 0.5)
    const u = unit(add(crown, f, -dot(crown, f)))
    const { arms } = body
    // The top hand is closed over the handle.
    const top = { ...arms.L, tip: lerp(arms.L.end, arms.L.tip, 0.4) }
    return {
      ...body,
      arms: { ...arms, L: top },
      face: { f, l: cross(u, f), u },
      gear: kettlebell(grip, REST, ACROSS).map((item) => ({
        ...inHand(body, 'L', item),
        name: 'kettlebell',
      })),
    }
  },
}

export const checks: SceneChecks = {
  planted: [
    { point: 'footL' },
    { point: 'footR' },
    { point: 'handR', on: 'thighR', from: 0.98, to: 0.1 },
    { point: 'handR', on: 'shinR', from: 0.4, to: 0.62 },
  ],
  holds: [{ hand: 'L', what: 'kettlebell' }],
}
