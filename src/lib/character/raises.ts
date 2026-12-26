// What the raises, flies and shoulder rotations share: arms with one soft bend that turn in the shoulder,
// dumbbells square to the forearm, the machine of the flies, the band of the rotations and the wall behind
// the back. Figures face -x, unless told otherwise.
import { MANNEQUIN } from '@/lib/exerciseAnimation'
import {
  add,
  dot,
  frameOf,
  HIP,
  RAD,
  SHOULDER,
  sub,
  unit,
  type Body,
  type Gear,
  type Side,
  type V3,
} from './body'
import { BAND, pulley, taut } from './cables'
import type { SceneChecks } from './checks/types'
import { CURL } from './curls'
import type { Camera } from './draw'
import { dense, ease } from './keys'
import { FEET, heldDumbbell, layers, palm, type Reach } from './overhead'
import type { Key, Movement } from './perform'
import { feet, flat, kneesOver, seated, SPINE, squat, stance, turned, type Pose } from './poses'
import { authored, type CharacterScene } from './scene'

type Arms = Pick<Body, 'arms'>
const SIDES = ['L', 'R'] as const
const { upperArm, forearm } = MANNEQUIN

/** From 0 with the weight down to 1 at shoulder height, in a loop of 84 frames: up in a second, a moment
 * there and down in two. */
export const raisedBy = (t: number) => ease(CURL, t)

// ---------------------------------------------------------------- Arms

/** An arm measured from the middle of the shoulders: where its hand is and where its elbow points. */
export type Arm = { hand: Reach; elbow: Reach }

/** The arm whose upper arm and forearm lie along these directions. */
export function armAlong(upper: Reach, fore: Reach): Arm {
  const [a, b] = [unit([...upper]), unit([...fore])]
  const whole = add(add([0, 0, 0], a, upperArm), b, forearm)
  return {
    hand: add([0, SHOULDER, 0], whole),
    elbow: add(add([0, 0, 0], a, upperArm), whole, -0.5),
  }
}

/** `way`, turned by so many degrees toward another direction that is square to it. */
const tipped = (way: V3, toward: V3, degrees: number): V3 =>
  add(add([0, 0, 0], way, Math.cos(degrees * RAD)), toward, Math.sin(degrees * RAD))

/** Lifted out to the side: 0 hangs and 90 is level. The arm stays `ahead` degrees in front of the body and
 * the elbow bends a little forward. */
export function liftedAside(angle: number, { ahead = 9, soft = 16 } = {}): Arm {
  const [c, s] = [Math.cos(ahead * RAD), Math.sin(ahead * RAD)]
  const [up, out] = [-Math.cos(angle * RAD), Math.sin(angle * RAD)]
  const upper: V3 = [s * out, c * out, up]
  return armAlong(upper, tipped(upper, [c, -s, 0], soft))
}

/** Level in front of the chest or beside it: 0 is straight ahead and 90 out to the side. `dip` is how many
 * degrees the hand is lower than the shoulder. */
export function sweptAside(angle: number, { dip = 0, soft = 20 } = {}): Arm {
  const way = (degrees: number): Reach => [
    Math.cos(degrees * RAD),
    Math.sin(degrees * RAD),
    -Math.tan(dip * RAD),
  ]
  return armAlong(way(angle + soft / 2), way(angle - soft / 2))
}

/** The hands and elbows of a key, for movements with `handsOnChest` and an upright chest. */
export const armsOf = (left: Arm, right = left): Required<Pick<Key, 'hands' | 'elbows'>> => ({
  hands: { L: [...left.hand], R: [right.hand[0], -right.hand[1], right.hand[2]] },
  elbows: {
    L: [-left.elbow[0], -left.elbow[1], left.elbow[2]],
    R: [-right.elbow[0], right.elbow[1], right.elbow[2]],
  },
})

/** A dumbbell in each of these hands. The handle is square to the forearm, as near to `axis` as it goes. */
export const dumbbellsAcross =
  (camera: Camera, axis: V3, hands: readonly Side[] = SIDES) =>
  (body: Arms): Gear[] =>
    hands.flatMap((k) => {
      const along = unit(sub(body.arms[k].end, body.arms[k].mid))
      return heldDumbbell(camera, body, k, add(axis, along, -dot(axis, along)))
    })

// ---------------------------------------------------------------- Rotations against a band

/** From the front, or one end of the turn would point at the viewer, and a little from above. */
const ROTATION: Camera = { yaw: 7, pitch: 17 }
/** Of the forearm from straight ahead: across the belly, and as far out as is comfortable. */
export const [BELLY, OUTSIDE] = [-50, 52]

/** Facing the viewer, the left upper arm still at the ribs and the forearm level, turning about it. The
 * band comes from `anchor` metres to the figure's left, below 0 from its right. */
export function rotation(from: number, to: number, anchor: number, still: number): CharacterScene {
  const onChest = { handsOnChest: true }
  const stand = squat({ on: FEET })
  const upper: Reach = [0.08, 0.15, -1]
  const height = stand.hip[2] + SPINE - upperArm
  const at: V3 = [anchor, -0.2, height]
  const { inHand } = layers(ROTATION)
  return authored(
    {
      ...onChest,
      grips: true,
      keys: dense(36, (t) => {
        const angle = (from + (to - from) * raisedBy(t)) * RAD
        const arm = armsOf(armAlong(upper, [Math.cos(angle), Math.sin(angle), 0]))
        return {
          ...stand,
          hands: { ...arm.hands, R: [0.01, -0.2, -0.34] as V3 },
          elbows: { L: (arm.elbows as Record<Side, V3>).L, R: [0.7, 1, 0] as V3 },
        }
      }).map((key) => turned(key, 90, onChest)),
      gear: (body) => {
        const hand = palm(body, 'L')
        const end: Gear = {
          kind: 'rod',
          a: add(hand, [0, 0, -0.06]),
          b: add(hand, [0, 0, 0.06]),
          r: BAND,
        }
        return [
          ...pulley(at, [Math.sign(anchor) * 0.06, 0, 0]),
          // As far as the fist, which covers its end.
          ...taut(at, add(hand, unit(sub(at, hand)), 0.035), { name: 'band', r: BAND }),
          { ...inHand(body, 'L', end), name: 'grip' },
        ]
      },
    },
    { camera: ROTATION, still },
  )
}

export const ROTATION_CHECKS: SceneChecks = {
  planted: [
    { point: 'footL' },
    { point: 'footR' },
    { point: 'handR', on: 'torso' },
    { point: 'elbowL', on: 'torso' },
  ],
  holds: [{ hand: 'L', what: 'grip' }],
}

// ---------------------------------------------------------------- The machine of the flies

/** The camera of the chest pad keeps the column clear of the far hand. */
const flyCamera = (chestPad: boolean): Camera => ({ yaw: chestPad ? 41 : 50, pitch: 12 })
const SEAT = 0.44
/** Painted behind the whole body. */
const BEHIND = 3

/** Two levers that turn over the shoulders and hang down to the handles. The column is behind a sitter who
 * leans back on the pad, and in front of one with the chest on it. */
function flyMachine(body: Arms, neck: V3, chestPad: boolean): Gear[] {
  const { inHand } = layers(flyCamera(chestPad))
  const top = neck[2] + 0.42
  const column = chestPad ? -0.86 : 0.34
  const back = chestPad ? undefined : BEHIND
  const tube = (a: V3, b: V3, r: number, behind?: number): Gear => ({
    kind: 'rod',
    a,
    b,
    r,
    back: behind,
    tone: 'light',
    name: 'machine',
  })
  const [pad, high, low, wide] = chestPad ? [-0.158, 0.09, 0.32, 0.24] : [0.155, 0.02, 0.44, 0.3]
  const middle = neck[2] - (high + low) / 2
  return [
    tube([column, 0, 0], [column, 0, top], 0.03, back),
    tube([column, 0, top], [0, 0, top], 0.026),
    tube([0, -SHOULDER, top], [0, SHOULDER, top], 0.022),
    tube([column, 0, 0.03], [chestPad ? 0.2 : 0, 0, 0.03], 0.03, BEHIND),
    tube([0, 0, 0], [0, 0, SEAT - 0.05], 0.028, BEHIND),
    tube([column, 0, middle], [pad, 0, middle], 0.022, back),
    {
      kind: 'slab',
      a: [-0.24, 0, SEAT - 0.035],
      b: [0.16, 0, SEAT - 0.035],
      across: [0, 1, 0],
      wide: 0.32,
      thick: 0.07,
      back: BEHIND,
      name: 'seat',
    },
    {
      kind: 'slab',
      a: [pad, 0, neck[2] - high],
      b: [pad, 0, neck[2] - low],
      across: [0, 1, 0],
      wide,
      thick: 0.07,
      back: chestPad ? 0.05 : BEHIND,
      name: 'pad',
    },
    ...SIDES.flatMap((k): Gear[] => {
      const [x, y, z] = palm(body, k)
      const axis: V3 = [0, k === 'L' ? -SHOULDER : SHOULDER, top]
      const grip: Gear = { kind: 'rod', a: [x, y, z - 0.09], b: [x, y, z + 0.09], r: 0.019 }
      return [
        tube(axis, axis, 0.034),
        tube(axis, [x, y, top], 0.018),
        tube([x, y, top], [x, y, z + 0.12], 0.016),
        { ...inHand(body, k, grip), name: `handle${k}` },
      ]
    }),
  ]
}

/** Sitting in that machine. `arm` follows the loop. */
export function flying(
  arm: (t: number) => Arm,
  { chestPad = false, still }: { chestPad?: boolean; still: number },
): CharacterScene {
  const body = seated({ height: SEAT, width: 0.28, toesOut: 8 })
  const neck = add(body.hip, [0, 0, 1], SPINE)
  return authored(
    {
      handsOnChest: true,
      grips: true,
      keys: dense(48, (t) => ({ ...body, ...armsOf(arm(t)) })),
      gear: (now) => flyMachine(now, neck, chestPad),
    },
    { camera: flyCamera(chestPad), still },
  )
}

export const FLY_CHECKS: SceneChecks = {
  planted: [
    { point: 'hip', on: 'seat' },
    { point: 'back', on: 'pad' },
    { point: 'footL' },
    { point: 'footR' },
  ],
  holds: [
    { hand: 'L', what: 'handleL' },
    { hand: 'R', what: 'handleR' },
  ],
}

// ---------------------------------------------------------------- Back to a wall

/** From the spine to the wall, to an elbow and to a wrist that lie on it. */
const [WALL, ELBOW, WRIST] = [0.125, 0.078, 0.088]

/** Facing the viewer with the back on a wall and the feet a step in front. `arms` gives the angles of the
 * upper arm and the forearm along the wall: 0 is out to the side and 90 straight up. */
export function backToWall(
  arms: (t: number) => readonly [upper: number, fore: number],
  view: Pick<CharacterScene, 'camera' | 'still'>,
): CharacterScene {
  const onChest = { handsOnChest: true }
  const both = stance({ width: 0.24, toesOut: 8, x: -0.29 })
  const on = { L: flat(both.L), R: flat(both.R) }
  const long = MANNEQUIN.thigh + MANNEQUIN.shin - 0.004
  const { ankle } = on.R
  const hip: V3 = [
    0,
    0,
    ankle[2] + Math.sqrt(long ** 2 - ankle[0] ** 2 - (Math.abs(ankle[1]) - HIP) ** 2),
  ]
  const body: Omit<Pose, 'hands'> = {
    hip,
    pelvis: {},
    chest: {},
    ...feet(on),
    knees: kneesOver(hip, {}, on),
  }
  // Back to the wall in the shoulder, and along it from there.
  const bone = (long: number, back: number, angle: number): Reach => {
    const flatly = Math.sqrt(long ** 2 - back ** 2)
    return [-back, flatly * Math.cos(angle * RAD), flatly * Math.sin(angle * RAD)]
  }
  const wall: Gear = {
    kind: 'slab',
    a: [0, WALL + 0.03, 0],
    b: [0, WALL + 0.03, 2.1],
    across: [1, 0, 0],
    wide: 1.36,
    thick: 0.06,
    tone: 'ground',
    back: BEHIND + 1,
    name: 'wall',
  }
  const movement: Movement = {
    ...onChest,
    keys: dense(48, (t) => {
      const [upper, fore] = arms(t)
      const arm = armAlong(bone(upperArm, ELBOW, upper), bone(forearm, WRIST - ELBOW, fore))
      return { ...body, ...armsOf(arm) }
    }).map((key) => turned(key, 90, onChest)),
    gear: () => [wall],
  }
  return authored(movement, view)
}

export const WALL_CHECKS: SceneChecks = {
  planted: [
    { point: 'footL' },
    { point: 'footR' },
    { point: 'hip', on: 'wall' },
    { point: 'back', on: 'wall' },
    { point: 'head', on: 'wall' },
  ],
  holds: [],
}

// ---------------------------------------------------------------- Leaning away from a post

/** A key whose arms are given from their own shoulders in space. For a chest that does not stand upright. */
export function armInSpace(neck: V3, chest: Key['chest'], k: Side, { hand, elbow }: Arm) {
  const side = k === 'L' ? 1 : -1
  const root = add(neck, frameOf(chest).l, side * SHOULDER)
  return {
    hand: add(root, [-hand[0], -side * (hand[1] - SHOULDER), hand[2]]),
    elbow: [-elbow[0], -side * elbow[1], elbow[2]] as V3,
  }
}

/** A post in pieces. The one in the fist of `k` lies just behind it. */
export function heldPost(camera: Camera, body: Arms, k: Side, height = 1.9): Gear[] {
  const { inHand } = layers(camera)
  const [x, y, z] = palm(body, k)
  const piece = (from: number, to: number): Gear => ({
    kind: 'rod',
    a: [x, y, from],
    b: [x, y, to],
    r: 0.026,
    name: 'post',
  })
  return [
    ...[0, 1].map((i) => piece(((z - 0.07) * i) / 2, ((z - 0.07) * (i + 1)) / 2)),
    inHand(body, k, piece(z - 0.07, z + 0.07)),
    piece(z + 0.07, height),
    { kind: 'disc', at: [x, y, 0.015], axis: [0, 0, 1], r: 0.1, thick: 0.03, name: 'post' },
  ]
}
