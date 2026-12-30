import type { SceneChecks } from '../checks/types'
import { add, cross, lerp, RAD, unit, type Gear, type V3 } from '../body'
import { dense, ease } from '../keys'
import { along, layers, palm, standing, type Reach } from '../overhead'
import { perform, type Movement } from '../perform'
import type { CharacterScene } from '../scene'

// Both hands on the sides of the handle, the bell up in front of the chest. Round the head to the left,
// with the bell hanging down behind the neck. The other way is for the second half of the set.
const camera = { yaw: 84, pitch: 10 }

/** How far round: 0 in front, 90 by the left ear, 180 behind the neck, where it slows down a little. */
const round = (t: number) => {
  const [rest, back, whole]: [[number, number], [number, number], [number, number]] = [
    [0.06, 0],
    [0.5, 180],
    [0.94, 360],
  ]
  // Held in front at both ends, or `ease` would turn back at the seam.
  const now = Math.min(0.94, Math.max(0.06, t))
  return (ease([rest, whole], now) + ease([rest, back, whole], now)) / 2
}
type Path = [number, Reach][]
/** The grip on the way to the left and behind: 0 in front, 1 behind the neck. It rises to let the right
 * forearm pass over the head. The stops outside belong to the other half of the circle. */
const GRIP: Path = [
  [-0.25, [0.215, -0.13, -0.02]],
  [0, [0.255, 0, -0.11]],
  [0.25, [0.215, 0.13, -0.02]],
  [0.5, [0.08, 0.205, 0.25]],
  [0.65, [-0.02, 0.13, 0.42]],
  [0.8, [-0.15, 0.1, 0.4]],
  [1, [-0.205, 0, 0.17]],
  [1.2, [-0.15, -0.1, 0.4]],
]
/** Where the elbow of the side that the bell is on points: forward, out and up. */
const NEAR: Path = [
  [-0.25, [0.5, 0.5, -0.8]],
  [0, [0.2, 0.5, -1]],
  [0.25, [0.2, 0.8, -1]],
  [0.5, [0.6, 1, -0.3]],
  [0.65, [0.6, 1, 0.1]],
  [0.8, [0.6, 0.9, 0.6]],
  [1, [0.35, 0.6, 1]],
  [1.2, [0.3, 1.2, 0.9]],
]
/** The same for the arm that reaches across. */
const ACROSS: Path = [
  [-0.25, [0.2, 0.8, -1]],
  [0, [0.2, 0.5, -1]],
  [0.25, [0.5, 0.5, -0.8]],
  [0.5, [0.7, 1, 0.2]],
  [0.65, [0.3, 1.3, 0.4]],
  [0.8, [0.3, 1.2, 0.9]],
  [1, [0.35, 0.6, 1]],
  [1.2, [0.6, 0.9, 0.6]],
]

const hands = (angle: number) => {
  // The way back to the front is the way there, mirrored.
  const side = angle > 180 ? -1 : 1
  const share = (side > 0 ? angle : 360 - angle) / 180
  const [forward, left, up] = along(GRIP, share)
  const grip: V3 = [forward, side * left, up]
  // The hand of the side that the bell is on goes behind, the other one in front.
  const apart = unit([-0.8 * Math.sin(angle * RAD), 1, 0])
  const elbow = (out: 1 | -1): V3 => {
    const [f, o, u] = along(out === side ? NEAR : ACROSS, share)
    return [-f, -out * o, u]
  }
  return {
    hands: { L: add(grip, apart, 0.06), R: add(grip, apart, -0.06) },
    elbows: { L: elbow(1), R: elbow(-1) },
  }
}
const movement: Movement = {
  handsOnChest: true,
  grips: true,
  keys: dense(48, (t) => ({ ...standing([0, 0, 0.2], { share: 0.1 }), ...hands(round(t)) })),
}

/** From the grip to the middle of the bell: up in front, back beside the ears and down behind. */
function bellWay(t: number): V3 {
  const angle = round(t)
  const [c, s] = [Math.cos(angle * RAD), Math.sin(angle * RAD)]
  return unit([0.75 * s * s + 0.45 * Math.max(0, -c) ** 2, -0.6 * s, c])
}

export const scene: CharacterScene = {
  camera,
  still: 0,
  reps: 1,
  shows: 'left',
  body: (t) => {
    const body = perform(movement, t)
    const { at, hand } = layers(camera)
    const [l, r] = [palm(body, 'L'), palm(body, 'R')]
    const [grip, way] = [lerp(l, r, 0.5), bellWay(t)]
    const across = unit(cross(cross(way, unit(add(l, r, -1))), way))
    const middle = add(grip, way, 0.135)
    const corner = (along: number, wide: number) => add(add(middle, way, -along), across, wide)
    const handle: Gear = {
      kind: 'band',
      points: [
        corner(0.05, 0.05),
        corner(0.135, 0.045),
        corner(0.135, -0.045),
        corner(0.05, -0.05),
      ],
      r: 0.015,
    }
    const bell: Gear = { kind: 'rod', a: middle, b: middle, r: 0.085 }
    // Both hands lie on the handle.
    const deep = Math.max(hand(body, 'L'), hand(body, 'R')) + 0.004
    return {
      ...body,
      gear: [bell, at(handle, deep)].map((item) => ({ ...item, name: 'kettlebell' })),
    }
  },
}

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'kettlebell' },
    { hand: 'R', what: 'kettlebell' },
  ],
}
