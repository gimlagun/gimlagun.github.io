// What the presses and extensions over the head share: the bar and the dumbbells in the hands, painted
// so that the hands cover what they hold, a standing body under a weight, and the path of a press.
// Figures face -x.
import { MANNEQUIN } from '@/lib/exerciseAnimation'
import {
  add,
  frameOf,
  lerp,
  RAD,
  SHOULDER,
  unit,
  type Body,
  type Gear,
  type Side,
  type Solid,
  type V3,
} from './body'
import { projector, type Camera } from './draw'
import type { Key } from './perform'
import { squat, stance, type Foot, type Pose, type Spot } from './poses'

type Arms = Pick<Body, 'arms'>
type Hands = Required<Pick<Key, 'hands' | 'elbows'>>
/** Forward, out to the side and up from the neck, along the chest. */
export type Reach = readonly [forward: number, out: number, up: number]

const SIDES = ['L', 'R'] as const
const outOf = (k: Side) => (k === 'L' ? -1 : 1)

// ---------------------------------------------------------------- Paint order

/** Enough to come before or after a hand, and too little to pass anything else. */
const JUST = 0.004

/** Where the equipment lies in the paint order of one camera. */
export function layers(camera: Camera) {
  const depth = (p: V3) => projector(camera).to(p).depth
  const middle = (item: Solid): V3 => {
    if (item.kind === 'disc') return item.at
    if (item.kind === 'box') return lerp(item.min, item.max, 0.5)
    if (item.kind === 'band') {
      return item.points.reduce<V3>((sum, p) => add(sum, p, 1 / item.points.length), [0, 0, 0])
    }
    return lerp(item.a, item.b, 0.5)
  }
  /** How deep a hand is painted: together with its forearm. */
  const hand = ({ arms }: Arms, k: Side) => depth(lerp(arms[k].mid, arms[k].end, 0.5))
  /** The piece, painted at this depth whatever its own. */
  const at = (item: Gear, wanted: number): Gear => ({
    ...item,
    back: wanted - depth(middle(item)),
  })
  return {
    depth,
    hand,
    at,
    /** The piece as something that a closed hand covers. */
    inHand: (body: Arms, k: Side, item: Gear) => at(item, hand(body, k) + JUST),
  }
}
/** The middle of a closed hand. */
export const palm = ({ arms }: Arms, k: Side): V3 => lerp(arms[k].end, arms[k].tip, 0.5)

/** A barbell across the figure through both hands. The hands cover it and it covers the body. */
export function heldBarbell(camera: Camera): (body: Arms) => Gear[] {
  const { inHand } = layers(camera)
  return (body) => {
    const [l, r] = [palm(body, 'L'), palm(body, 'R')]
    const [x, , z] = lerp(l, r, 0.5)
    const on = (y: number): V3 => [x, y, z]
    const rod = (from: number, to: number, thick = 0.014): Gear => ({
      kind: 'rod',
      a: on(from),
      b: on(to),
      r: thick,
    })
    const plate = (y: number): Gear => ({
      kind: 'disc',
      at: on(y),
      axis: [0, 1, 0],
      r: 0.21,
      thick: 0.05,
    })
    const inside = (p: V3) => p[1] - Math.sign(p[1]) * 0.05
    const outside = (p: V3) => p[1] + Math.sign(p[1]) * 0.05
    return [
      rod(-0.72, -0.6, 0.02),
      plate(-0.6),
      rod(-0.6, outside(l)),
      inHand(body, 'L', rod(outside(l), inside(l))),
      rod(inside(l), inside(r)),
      inHand(body, 'R', rod(inside(r), outside(r))),
      rod(outside(r), 0.6),
      plate(0.6),
      rod(0.6, 0.72, 0.02),
    ].map((item) => ({ ...item, name: 'barbell' }))
  }
}

/** A dumbbell in the hand. The hand covers the handle, and of its two ends only the nearer one may
 * cover the hand. */
export function heldDumbbell(camera: Camera, body: Arms, k: Side, axis: V3 = [0, 1, 0]): Gear[] {
  const { at, hand, depth } = layers(camera)
  const [grip, way, level] = [palm(body, k), unit(axis), hand(body, k)]
  const end = (side: 1 | -1): Gear => {
    const place = add(grip, way, side * 0.1)
    const near = depth(place) < depth(grip)
    return at(
      { kind: 'disc', at: place, axis: way, r: 0.065, thick: 0.06 },
      level + (near ? -JUST : JUST),
    )
  }
  const handle: Gear = { kind: 'rod', a: add(grip, way, -0.1), b: add(grip, way, 0.1), r: 0.014 }
  return [at(handle, level + 2 * JUST), end(1), end(-1)].map((item) => ({
    ...item,
    name: `dumbbell${k}`,
  }))
}

/** A dumbbell in each hand, with the handles across the figure: palms forward. */
export const pairOfDumbbells =
  (camera: Camera) =>
  (body: Arms): Gear[] =>
    SIDES.flatMap((k) => heldDumbbell(camera, body, k))

// ---------------------------------------------------------------- Body

/** Both hands and elbows the same, measured from the neck of a chest at this lean: for movements with
 * `handsOnChest`. `elbows` is where they point, forward, out and up. */
export function pressing([forward, out, up]: Reach, elbows: Reach, lean = 0): Hands {
  const { f, u } = frameOf({ pitch: lean })
  const toward = (k: Side): V3 => add(add([0, outOf(k) * elbows[1], 0], f, elbows[0]), u, elbows[2])
  return {
    hands: { L: [forward, out, up], R: [forward, -out, up] },
    elbows: { L: toward('L'), R: toward('R') },
  }
}

/** Hands of still upper arms whose forearms fold: `folded` is 0 for straight arms and about 130 for a
 * weight behind the head. The upper arms point up and `tilt` degrees forward from the chest. `apart` is
 * from the middle to an elbow and to a hand. */
export function folding(
  folded: number,
  {
    tilt = 0,
    apart,
    lean = 0,
  }: { tilt?: number; apart: [elbow: number, hand: number]; lean?: number },
): Hands {
  const { upperArm, forearm } = MANNEQUIN
  const bone = (from: number, to: number, long: number, angle: number): Reach => {
    const flat = Math.sqrt(long ** 2 - (to - from) ** 2)
    return [flat * Math.sin(angle * RAD), to - from, flat * Math.cos(angle * RAD)]
  }
  const upper = bone(SHOULDER, apart[0], upperArm, tilt)
  const fore = bone(apart[0], apart[1], forearm, tilt - folded)
  return pressing([upper[0] + fore[0], apart[1], upper[2] + fore[2]], upper, lean)
}

/** Between stops of [share, place]: each number eases by itself and passes the stops without a halt. */
export function along(stops: readonly (readonly [number, Reach])[], share: number): Reach {
  const next = Math.max(
    1,
    stops.findIndex(([at]) => at >= share),
  )
  const stop = (i: number) => stops[Math.max(0, Math.min(stops.length - 1, i))] as (typeof stops)[0]
  const [[t0, from], [t1, to]] = [stop(next - 1), stop(next)]
  const u = Math.max(0, Math.min(1, (share - t0) / (t1 - t0)))
  const slope = (i: number, axis: 0 | 1 | 2) => {
    const [[a, p], [b, q]] = [stop(i - 1), stop(i + 1)]
    return ((q[axis] - p[axis]) / (b - a)) * (t1 - t0)
  }
  const one = (axis: 0 | 1 | 2) => {
    const [a, b, da, db] = [from[axis], to[axis], slope(next - 1, axis), slope(next, axis)]
    const [u2, u3] = [u * u, u * u * u]
    return (
      a * (2 * u3 - 3 * u2 + 1) + b * (3 * u2 - 2 * u3) + da * (u3 - 2 * u2 + u) + db * (u3 - u2)
    )
  }
  return [one(0), one(1), one(2)]
}

/** The feet of the family: about as wide as the hips. */
export const FEET = stance({ width: 0.25, toesOut: 8 })

/** Standing tall with a weight at `load` from the neck. What stays over the feet is between the body and
 * the weight, `share` of the way to it: less for a light one. `lower` brings the hips down from there. */
export function standing(
  [forward, , up]: Reach,
  { lean = 0, share = 0.5, on = FEET as Record<Side, Spot | Foot>, lower = 0 } = {},
): Omit<Pose, 'hands'> {
  const pose = (height?: number) =>
    squat({
      on,
      height,
      lean,
      pelvis: lean * 0.4,
      over: [0.03 * (1 - share) + forward * share, up * share],
    })
  const tall = pose()
  return lower > 0 ? pose(tall.hip[2] - lower) : tall
}

/** Up in a second, a moment locked out, and down a little slower. */
export const PRESS: [number, number][] = [
  [0.04, 0],
  [0.4, 1],
  [0.52, 1],
  [0.97, 0],
]

// ---------------------------------------------------------------- Press machines

type Sitter = Pick<Body, 'arms' | 'hip' | 'neck'>
/** Painted behind the whole body. */
const BEHIND = 3

/** A machine with a seat, a back pad and a column behind the sitter, who faces +x. Two levers turn
 * about `pivot`, `wide` from the middle, and end in the handles. */
export function pressMachine(
  camera: Camera,
  body: Sitter,
  { pivot: [x, z], wide }: { pivot: readonly [number, number]; wide: number },
): Gear[] {
  const { inHand } = layers(camera)
  const { hip, neck } = body
  const column = -0.5
  const seat = hip[2] - 0.115
  const tube = (a: V3, b: V3, r: number, back?: number): Gear => ({
    kind: 'rod',
    a,
    b,
    r,
    back,
    tone: 'light',
  })
  const pad = (a: V3, b: V3): Gear => ({
    kind: 'slab',
    a,
    b,
    across: [0, 1, 0],
    wide: 0.3,
    thick: 0.07,
    back: BEHIND,
  })
  const behind = lerp(hip, neck, 0.6)
  const levers = SIDES.flatMap((k): Gear[] => {
    const hand = palm(body, k)
    // The left of a sitter who faces +x is the far side.
    const y = -outOf(k) * wide
    const elbow: V3 = [hand[0], y, hand[2]]
    const grip = add(hand, [0, outOf(k), 0], 0.06)
    return [
      tube([x, y, z], elbow, 0.018),
      inHand(body, k, { kind: 'rod', a: elbow, b: grip, r: 0.018 }),
    ].map((item) => ({ ...item, name: `lever${k}` }))
  })
  return [
    ...[
      tube([column, 0, 0], [column, 0, Math.max(z, neck[2])], 0.03, BEHIND),
      tube([column, 0, z], [x, 0, z], 0.026, x > 0 ? 0 : BEHIND),
      tube([column, 0, 0.03], [hip[0] + 0.2, 0, 0.03], 0.03, BEHIND),
      tube([hip[0], 0, 0], [hip[0], 0, seat - 0.05], 0.028, BEHIND),
      tube([behind[0] - 0.17, 0, behind[2]], [column, 0, behind[2]], 0.022, BEHIND),
      tube([x, -wide, z], [x, wide, z], 0.018, x > 0 ? 0 : BEHIND),
      pad([hip[0] - 0.16, 0, seat - 0.035], [hip[0] + 0.24, 0, seat - 0.035]),
      pad(add(lerp(hip, neck, 0.12), [-0.155, 0, 0]), add(lerp(hip, neck, 1), [-0.155, 0, 0])),
    ].map((item) => ({ ...item, name: 'machine' })),
    ...levers,
  ]
}
