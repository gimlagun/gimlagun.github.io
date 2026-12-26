// What the small quick jumps share: a body that flies and lands with gravity, lines on the floor and a
// jump rope. Times are in frames, of which the app shows 24 in a second.
import { MANNEQUIN } from '@/lib/exerciseAnimation'
import {
  add,
  dot,
  footOnBall,
  lerp,
  sub,
  unit,
  type Body,
  type Gear,
  type Side,
  type V3,
} from './body'
import type { SceneChecks } from './checks/types'
import { perform, type Key, type Movement } from './perform'
import { feet, kneesOver, rolling, sides, type Pose } from './poses'
import type { CharacterScene } from './scene'
import { flow, FPS, type Stops } from './throws'

// ---------------------------------------------------------------- Flight

/** In metres per frame per frame. */
const GRAVITY = 9.81 / FPS ** 2

/** Shares of the body's weight, for one limb of a pair, and where along the part the weight is. */
const WEIGHTS = {
  head: 0.08,
  trunk: 0.5,
  upper: 0.028,
  fore: 0.022,
  thigh: 0.1,
  shin: 0.046,
  foot: 0.014,
}

/** The centre of the weight of the body: what flies on a parabola in a jump. */
export function centreOf({ head, neck, hip, arms, legs }: Body): V3 {
  const parts: [V3, number][] = [
    [head, WEIGHTS.head],
    [lerp(hip, neck, 0.5), WEIGHTS.trunk],
    ...[arms.L, arms.R].flatMap(({ root, mid, end, tip }): [V3, number][] => [
      [lerp(root, mid, 0.44), WEIGHTS.upper],
      [lerp(mid, lerp(end, tip, 0.5), 0.6), WEIGHTS.fore],
    ]),
    ...[legs.L, legs.R].flatMap(({ root, mid, end, shoe }): [V3, number][] => [
      [lerp(root, mid, 0.43), WEIGHTS.thigh],
      [lerp(mid, end, 0.43), WEIGHTS.shin],
      [lerp(end, shoe[2] as V3, 0.5), WEIGHTS.foot],
    ]),
  ]
  const all = parts.reduce((sum, [, weight]) => sum + weight, 0)
  return parts.reduce<V3>((sum, [p, weight]) => add(sum, p, weight / all), [0, 0, 0])
}

type Flight = {
  /** The frames of touch-down and of the take-off after it. */
  lands: number
  leaves: number
  /** Heights of the centre of the weight at those two moments. */
  from: number
  to: number
}
/** The height of the centre of the weight in a loop of `total` frames with these jumps. The legs take each
 * fall and give it back without a stop, and in between the body flies. */
export function bounce(jumps: readonly Flight[], total: number): (frame: number) => number {
  const at = (i: number): Flight => {
    const jump = jumps[((i % jumps.length) + jumps.length) % jumps.length] as Flight
    const shift = total * Math.floor(i / jumps.length)
    return { ...jump, lands: jump.lands + shift, leaves: jump.leaves + shift }
  }
  /** Speed upward at the take-off of a jump and at the landing after it. */
  const speeds = (i: number) => {
    const [jump, next] = [at(i), at(i + 1)]
    const long = next.lands - jump.leaves
    const up = (GRAVITY * long) / 2 + (next.from - jump.to) / long
    return [up, up - GRAVITY * long] as const
  }
  return (frame) => {
    const i = jumps.findLastIndex(({ lands }) => lands <= frame)
    const { lands, leaves, from, to } = at(i)
    const [up] = speeds(i)
    if (frame >= leaves) {
      const air = frame - leaves
      return to + up * air - (GRAVITY * air ** 2) / 2
    }
    const [, down] = speeds(i - 1)
    const long = leaves - lands
    const u = (frame - lands) / long
    const [u2, u3] = [u * u, u * u * u]
    return (
      from * (2 * u3 - 3 * u2 + 1) +
      to * (3 * u2 - 2 * u3) +
      long * (down * (u3 - 2 * u2 + u) + up * (u3 - u2))
    )
  }
}

/** Where the centre of the weight is sideways when it goes from side to side: as far as `most` in the middle of
 * a turn of `turn` frames at frame `at`, and the same on the other side `half` a loop later. Between the
 * turns it keeps its speed, as it must in the air. */
export function swaying(most: number, { at, turn, half }: Record<'at' | 'turn' | 'half', number>) {
  const speed = most / ((half - turn) / 2 + turn / 4)
  return (frame: number) => {
    const since = (((frame - at + turn / 2) % (2 * half)) + 2 * half) % (2 * half)
    const [side, s] = since < half ? [1, since] : [-1, since - half]
    const from = (speed * (half - turn)) / 2
    return side * (s < turn ? from + speed * s * (1 - s / turn) : from - speed * (s - turn))
  }
}

/** The pose whose centre of weight is at `goal`, for a pose made from the place of the hips. A
 * coordinate that is left out keeps the one of `start`. */
export function carried(
  make: (hip: V3) => Pose,
  start: V3,
  goal: readonly [x?: number, y?: number, z?: number],
  movement: Omit<Movement, 'keys'>,
): Pose {
  let hip = start
  for (let i = 0; i < 12; i += 1) {
    const now = centreOf(bodyOf(make(hip), movement))
    hip = hip.map((p, k) => p + ((goal[k] ?? now[k] ?? 0) - (now[k] ?? 0))) as V3
  }
  return make(hip)
}
const bodyOf = (pose: Pose, movement: Omit<Movement, 'keys'>) =>
  perform({ ...movement, keys: [{ t: 0, ...pose }] }, 0)

/** From the hip joint to the ankle, for a knee bent by these degrees. */
export function legLength(knee: number): number {
  const { thigh, shin } = MANNEQUIN
  return Math.sqrt(thigh ** 2 + shin ** 2 + 2 * thigh * shin * Math.cos((knee * Math.PI) / 180))
}

/** A `flow` through stops of one hop, for every hop of a loop. */
export const eachHop = (long: number, stops: Stops) => {
  const value = flow(stops, long)
  return (frame: number) => value(frame % long)
}

type Hop = {
  /** Frames on the floor and in the air. A hop starts at its touch-down. */
  contact: number
  flight: number
  /** Hops in the loop. The functions below get the frame in the whole loop. */
  count: number
  /** Degrees that the heels are up in the air, at take-off and at landing. In between the ankles take the
   * fall. */
  heel: (frame: number) => number
  /** Bend of the knees. On the floor they bend further only once the heels are down. */
  knee: (frame: number) => number
  /** How far the ankles are sideways from the hip joints. */
  aside?: (frame: number) => number
  /** The whole body for hips at this height, with the balls of the feet `up` from the floor and the heels
   * up by `heel` degrees. */
  pose: (frame: number, height: number, up: number, heel: number) => Pose
  /** Where the centre of the weight is along x, for a hop that travels. */
  across?: (frame: number) => number
  movement: Omit<Movement, 'keys'>
}
/** Degrees that the heels stay up at the lowest point of a contact: they only brush the floor. */
const LOW_HEEL = 3

/** The keys of jumps from two feet, one for every frame. */
export function hopping(hop: Hop): Key[] {
  const { contact, flight, count, heel, knee, pose, across, movement } = hop
  const long = contact + flight
  const total = Math.round(long * count)
  /** Hips over balls of the feet, with this bend in the knees. */
  const tall = (frame: number, up = heel(frame)) =>
    Math.sqrt((legLength(knee(frame)) - 0.002) ** 2 - (hop.aside?.(frame) ?? 0) ** 2) +
    footOnBall([0, 0, 0], [-1, 0, 0], up).ankle[2]
  /** The heels that bring the hips to this height without more bend in the knees. */
  const heelFor = (frame: number, height: number) => {
    let [low, high] = [LOW_HEEL, 60]
    for (let i = 0; i < 16; i += 1) {
      const middle = (low + high) / 2
      if (tall(frame, middle) > height) high = middle
      else low = middle
    }
    return low
  }
  const standing = (frame: number) =>
    centreOf(bodyOf(pose(frame, tall(frame), 0, heel(frame)), movement))[2]
  const height = bounce(
    Array.from({ length: count }, (_, i) => {
      const [lands, leaves] = [i * long, i * long + contact]
      return { lands, leaves, from: standing(lands), to: standing(leaves) }
    }),
    total,
  )
  return Array.from({ length: total }, (_, frame): Key => {
    const down = frame % long < contact
    const x = across?.(frame)
    const make = ([dx, , z]: V3): Pose => {
      const made = down
        ? pose(frame, z, 0, heelFor(frame, z))
        : pose(frame, z, Math.max(0, z - tall(frame)), heel(frame))
      return x === undefined ? made : { ...made, hip: add(made.hip, [dx, 0, 0]) }
    }
    const goal = [x, undefined, height(frame)] as const
    return { t: frame / total, ...carried(make, [0, 0, tall(frame)], goal, movement) }
  })
}

/** For `planted` in the checks: both feet on the balls from touch-down until `to`, a share of one hop, in
 * each of `count` hops. The loop begins `after` the first touch-down, also in shares of a hop. */
export const onBothBalls = (count: number, to: number, after = 0): SceneChecks['planted'] =>
  Array.from({ length: count }, (_, i) =>
    (['ballL', 'ballR'] as const).map((point) => ({
      point,
      from: ((i - after + count) % count) / count,
      to: (i + to - after) / count,
    })),
  ).flat()

// ---------------------------------------------------------------- Lines on the floor

/** A line on the floor at this x, running toward the viewer. Everything else is painted over it. */
export const floorLine = (x: number, from = -0.45, to = 0.45): Gear => ({
  kind: 'slab',
  a: [x, from, 0.001],
  b: [x, to, 0.001],
  across: [1, 0, 0],
  wide: 0.03,
  thick: 0.002,
  back: 3,
  name: 'line',
})

// ---------------------------------------------------------------- A jump rope

type RopeJump = {
  contact: number
  flight: number
  /** Jumps in a loop. */
  count: number
  heels: { lands: number; leaves: number; air: number }
  knees: { lands: number; down: number; leaves: number; air: number }
}
/** A figure that faces -x and jumps on the spot with its elbows at the ribs and its fists beside the hips.
 * The feet stay under the straight body. For `withRope`. */
export function ropeJump({ contact, flight, count, heels, knees }: RopeJump): Movement {
  const long = contact + flight
  const apex = contact + flight / 2
  const partWay = (air: number, floor: number) => air + (floor - air) * 0.35
  const heel = eachHop(long, [
    [0, heels.lands],
    [contact, heels.leaves],
    // Soon flatter than at take-off, or the toes would hang down to the rope.
    [contact + 1, partWay(heels.air, heels.leaves)],
    [apex, heels.air],
    [long - 1, partWay(heels.air, heels.lands)],
  ])
  const knee = eachHop(long, [
    [0, knees.lands],
    [contact / 2, knees.down],
    [contact, knees.leaves],
    [apex, knees.air],
  ])
  const movement: Omit<Movement, 'keys'> = {
    handsOnChest: true,
    grips: true,
    onBall: ['L', 'R'],
  }
  const pose = (_: number, height: number, up: number, heels: number): Pose => {
    const on = sides((side) =>
      rolling({ ball: [-0.055, side * 0.075, up], toward: -side * 4 }, heels),
    )
    const pelvis = { pitch: 3 }
    const hip: V3 = [0, 0, height]
    return {
      hip,
      pelvis,
      chest: { pitch: 4 },
      face: { pitch: 2 },
      ...feet(on),
      knees: kneesOver(hip, pelvis, on),
      hands: sides((side) => [0.17, side * -0.31, -0.4]),
      elbows: sides((side) => [1, side * 0.25, -0.2]),
    }
  }
  return { ...movement, keys: hopping({ contact, flight, count, heel, knee, movement, pose }) }
}

/** The rope is part of an ellipse. Its middle lies this share of the way from the line between the hands to
 * the far end of the rope. */
const CENTRE = 0.36
/** Where the ellipse meets the handles, as an angle below its middle. */
const MEETS = Math.asin(CENTRE / (1 - CENTRE))
const PIECES = 16
const ROPE = 0.011
const HANDLE = 0.1

type Turning = {
  /** Where the rope is, in turns: 0 over the head, 0.25 in front, 0.5 under the feet. */
  turn: (t: number) => number
  /** From the line between the hands to the middle of the rope. */
  reach: number
}
/** The scene of a figure that faces -x with a rope between its fists. The rope stays about as long and turns
 * about the hands; the fists and the handles circle along with it. */
export function withRope(scene: CharacterScene, { turn, reach }: Turning): CharacterScene {
  return {
    ...scene,
    body: (t) => {
      const body = scene.body(t)
      const angle = 2 * Math.PI * turn(t)
      const away: V3 = [-Math.sin(angle), 0, Math.cos(angle)]
      const hold = (k: Side) => {
        const arm = body.arms[k]
        const side: V3 = [0, k === 'L' ? -1 : 1, 0]
        // The wrist bends toward the rope, a little.
        const along = unit(sub(arm.tip, arm.end))
        const bent = unit(add(along, add(away, along, -dot(away, along)), 0.3))
        const tip = add(arm.end, bent, Math.hypot(...sub(arm.tip, arm.end)))
        const grip = lerp(arm.end, tip, 0.5)
        const axis = unit(add(side, away, 0.35))
        const end = add(grip, axis, HANDLE)
        const handle: Gear = {
          kind: 'rod',
          a: add(grip, axis, -0.03),
          b: end,
          r: 0.017,
          name: `handle${k}`,
        }
        return { arm: { ...arm, tip }, handle, end }
      }
      const [l, r] = [hold('L'), hold('R')]
      const middle = lerp(l.end, r.end, 0.5)
      const far = add(
        middle,
        away,
        reach - dot(sub(middle, lerp(body.arms.L.end, body.arms.R.end, 0.5)), away),
      )
      const wide = (r.end[1] - l.end[1]) / 2 / Math.cos(MEETS)
      const points = Array.from({ length: 2 * PIECES + 1 }, (_, i): V3 => {
        const at = -MEETS + ((Math.PI + 2 * MEETS) * i) / (2 * PIECES)
        const [x, y, z] = lerp(middle, far, CENTRE + (1 - CENTRE) * Math.sin(at))
        return [x, y - wide * Math.cos(at), z]
      })
      const rope = Array.from({ length: PIECES }, (_, i): Gear => ({
        kind: 'band',
        points: points.slice(2 * i, 2 * i + 3),
        r: ROPE,
        name: 'rope',
      }))
      return {
        ...body,
        arms: { L: l.arm, R: r.arm },
        gear: [...(body.gear ?? []), l.handle, r.handle, ...rope],
      }
    },
  }
}
