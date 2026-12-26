// What jumps share. A scene says where the weight of the body is, not the hips: on the floor over the
// feet, in the air on the curve of a thrown thing. The hips follow from that. Times are in frames.
import { MANNEQUIN } from '@/lib/exerciseAnimation'
import {
  add,
  ballOfFoot,
  bendToes,
  frameOf,
  HIP,
  lerp,
  RAD,
  sub,
  type Body,
  type Gear,
  type Side,
  type V3,
} from './body'
import { perform, type Key, type Movement } from './perform'
import { feet, kneesOver, mirrored, rolling, sides, type Foot, type Pose } from './poses'
import { flow, FPS, type Stops } from './throws'

/** Metres per frame, every frame. */
const GRAVITY = 9.81 / FPS ** 2
const LEG = MANNEQUIN.thigh + MANNEQUIN.shin - 0.002

/** Shares of the weight of a body, and how far along the part its middle is. */
const WEIGHTS = { head: 0.081, trunk: 0.497, upper: 0.028, fore: 0.022, thigh: 0.1, shin: 0.0465 }
const FOOT = 0.0145
/** The middle of the weight of a body. */
export function weightOf({ hip, neck, head, arms, legs }: Body): V3 {
  let sum: V3 = [0, 0, 0]
  const put = (share: number, at: V3) => {
    sum = add(sum, at, share)
  }
  put(WEIGHTS.head, head)
  put(WEIGHTS.trunk, lerp(hip, neck, 0.5))
  for (const k of ['L', 'R'] as const) {
    const [arm, leg] = [arms[k], legs[k]]
    put(WEIGHTS.upper, lerp(arm.root, arm.mid, 0.44))
    put(WEIGHTS.fore, lerp(arm.mid, arm.tip, 0.55))
    put(WEIGHTS.thigh, lerp(leg.root, leg.mid, 0.43))
    put(WEIGHTS.shin, lerp(leg.mid, leg.end, 0.43))
    put(FOOT, lerp(leg.shoe[1] as V3, leg.shoe[2] as V3, 0.5))
  }
  return sum
}

/** The ball of a foot, how many degrees its heel is up (below 0 the toes are) and where it points, in
 * degrees like `yaw`. */
export type Step = { x: number; y: number; z: number; heel: number; toward: number }
/** What is left out stays as it was at the stop before. Two stops alike keep the foot in place. */
export type Steps = [Step & { f: number }, ...(Partial<Step> & { f: number })[]]
type Way = Partial<Step> & {
  /** How high the ball comes halfway, above the higher end. */
  over?: number
  /** Heel when it leaves the floor. */
  push?: number
  /** Places to pass, at a share of the step, instead of the one halfway. */
  via?: (Partial<Step> & { at: number })[]
}
/** A foot that steps. Each entry has the frames in which it is off the floor and where it goes; with a
 * `heel` below 0 it lands on its heel. In between it stands. */
export function stepping(
  start: Step,
  ways: readonly (readonly [lift: number, down: number, to: Way])[],
): Steps {
  const stops: Steps = [{ f: 0, ...start }]
  let now = start
  for (const [lift, down, { over = 0.07, push = 35, via, ...to }] of ways) {
    const next: Step = { ...now, heel: 0, ...to }
    const middle = {
      at: 0.5,
      x: (now.x + next.x) / 2,
      y: (now.y + next.y) / 2,
      z: Math.max(now.z, next.z) + over,
      heel: push * 0.7,
      toward: (now.toward + next.toward) / 2,
    }
    const lands = next.heel < 0 ? next.z - 0.16 * Math.sin(next.heel * RAD) : next.z
    stops.push(
      { ...now, f: Math.max(lift - 5, (stops.at(-1)?.f ?? 0) + 0.5) },
      { ...now, f: lift, heel: push },
      ...(via ?? [middle]).map(({ at, ...place }) => ({ ...place, f: lift + (down - lift) * at })),
      { ...next, f: down, z: lands },
    )
    now = { ...next, heel: 0 }
    if (next.heel !== 0) stops.push({ ...now, f: down + 3 })
  }
  return stops
}

/** Where a foot stands at rest, for a body whose middle is at x and that faces -x (-1) or +x (1). */
export const standing = (k: Side, x: number, facing: 1 | -1, z = 0): Step => ({
  x: x + 0.055 * facing,
  y: (k === 'L' ? 0.11 : -0.11) * facing,
  z,
  heel: 0,
  toward: facing === 1 ? 180 : 0,
})
/** The first two steps of a turn on the spot past the viewer, away from `facing`: the near foot opens,
 * then the other one comes round. Two more steps to `standing` finish it. */
export const opening = (x: number, facing: 1 | -1): [near: Way, other: Way] => [
  { x: x - 0.135 * facing, y: -0.1, toward: 90 + 20 * facing },
  { x: x + 0.085 * facing, y: -0.09, toward: 90 - 30 * facing },
]

/** Steps of both feet, with the weight over the foot that stands and the hips between the two. It comes
 * to rest again `settle` frames after the last one. */
export function walking(
  start: Record<Side, Step>,
  moves: [k: Side, lift: number, down: number, to: Way][],
  settle = 7,
) {
  const now = { ...start }
  const middle = ({ x, y, toward }: Step): V3 => add([x, y, 0], frameOf({ yaw: toward }).f, -0.055)
  const stops: { f: number; at: V3; yaw: number }[] = []
  const rest = (f: number) => {
    const { L, R } = now
    stops.push({ f, at: lerp(middle(L), middle(R), 0.5), yaw: (L.toward + R.toward) / 2 })
  }
  rest((moves[0]?.[1] ?? 0) - settle)
  for (const [k, lift, down, to] of moves) {
    const { x, y, toward } = { ...now[k], ...to }
    const next = { ...now[k], x, y, toward, z: to.z ?? now[k].z }
    const other = now[k === 'L' ? 'R' : 'L']
    stops.push({
      f: (lift + down) / 2,
      at: lerp(middle(other), lerp(middle(now[k]), middle(next), 0.6), 0.25),
      yaw: (other.toward + now[k].toward * 0.4 + next.toward * 0.6) / 2,
    })
    now[k] = { ...next, heel: 0 }
  }
  rest((moves.at(-1)?.[2] ?? 0) + settle)
  const waysOf = (k: Side) =>
    stepping(
      start[k],
      moves.flatMap(([side, lift, down, to]) => (side === k ? [[lift, down, to] as const] : [])),
    ).slice(1)
  const curve = (get: (stop: (typeof stops)[number]) => number): Stops =>
    stops.map((stop) => [stop.f, get(stop)] as const)
  return {
    L: waysOf('L'),
    R: waysOf('R'),
    x: curve(({ at }) => at[0]),
    y: curve(({ at }) => at[1]),
    yaw: curve(({ yaw }) => yaw),
  }
}

/** Extra to the way that a foot takes in the air, at a share of the flight: forward and up from the
 * body, and its own `heel`. */
type Tuck = { at: number; ahead?: number; up?: number; heel?: number }
export type Flight = { leave: number; land: number; L?: Tuck[]; R?: Tuck[] }

export type Jump = {
  frames: number
  /** The middle of the weight. Give it a stop where each flight leaves and lands. */
  weight: { x: Stops; y?: Stops; z: Stops }
  flights: Flight[]
  L: Steps
  R: Steps
  yaw?: Stops
  /** Degrees that the chest turns ahead of the hips. */
  ahead?: Stops
  lean: Stops
  /** Lean of the pelvis as a share of that of the chest. */
  pelvis?: number
  /** The face, down from level. */
  look?: Stops
  /** Swing of both arms, or of each: 0 hangs down, 90 is ahead, below 0 behind. */
  arms: Stops | Record<Side, Stops>
  /** From shoulder to wrist: 0.53 is straight. */
  reach?: Stops
  /** From the middle to each wrist. */
  out?: number
}

type Curve = (f: number) => number
const steady =
  (value: number): Curve =>
  () =>
    value
const curveOf = (stops: Stops | undefined, frames: number, usual = 0): Curve =>
  stops && stops.length > 1 ? flow(stops, frames) : steady(stops?.[0]?.[1] ?? usual)

const NAMES = ['x', 'y', 'z', 'heel', 'toward'] as const
/** Where a foot is at every frame, as if there were no flights. */
function walked(steps: Steps, frames: number): (f: number) => Step {
  let now: Step = steps[0]
  const whole = steps.map((step) => (now = { ...now, ...step }))
  const curves = NAMES.map((name) =>
    curveOf(
      whole.map((step, i) => [steps[i]?.f ?? 0, step[name]] as const),
      frames,
    ),
  )
  return (f) => Object.fromEntries(NAMES.map((name, i) => [name, (curves[i] as Curve)(f)])) as Step
}

/** One number of the weight: a curve on the floor that takes off and lands at the speed of the flight. */
function weighted(given: Stops, flights: Flight[], frames: number, falls: number): Curve {
  if (given.length < 2) return steady(given[0]?.[1] ?? 0)
  const plain = flow(given, frames)
  const missing = flights
    .flatMap(({ leave, land }) => [leave, land])
    .filter((f) => !given.some(([time]) => time === f))
  const stops: Stops = [...given, ...missing.map((f) => [f, plain(f)] as const)].sort(
    ([a], [b]) => a - b,
  )
  const count = stops.length
  const at = (i: number) => {
    const [f, value] = stops[((i % count) + count) % count] as Stops[number]
    return [f + frames * Math.floor(i / count), value] as const
  }
  const valueAt = (f: number) => stops.find(([time]) => time === f)?.[1] ?? 0
  const speeds = new Map<number, number>()
  for (const { leave, land } of flights) {
    const long = land - leave
    const mean = (valueAt(land) - valueAt(leave)) / long
    speeds.set(leave, mean + (falls * long) / 2)
    speeds.set(land, mean - (falls * long) / 2)
  }
  const slope = (i: number) => (at(i + 1)[1] - at(i)[1]) / (at(i + 1)[0] - at(i)[0])
  const tangent = (i: number) => {
    const speed = speeds.get(stops[((i % count) + count) % count]?.[0] ?? NaN)
    if (speed !== undefined) return speed
    const [a, b] = [slope(i - 1), slope(i)]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  }
  return (f) => {
    const flight = flights.find(({ leave, land }) => f > leave && f < land)
    if (flight) {
      const { leave, land } = flight
      const [a, b] = [valueAt(leave), valueAt(land)]
      const u = (f - leave) / (land - leave)
      return a + (b - a) * u + (falls / 2) * (f - leave) * (land - f)
    }
    const i = stops.findLastIndex(([time]) => time <= f)
    const [[f0, v0], [f1, v1]] = [at(i), at(i + 1)]
    const h = f1 - f0
    const u = (f - f0) / h
    const [u2, u3] = [u * u, u * u * u]
    return (
      v0 * (2 * u3 - 3 * u2 + 1) +
      v1 * (3 * u2 - 2 * u3) +
      h * (tangent(i) * (u3 - 2 * u2 + u) + tangent(i + 1) * (u3 - u2))
    )
  }
}

const about = ([x, y, z]: V3, degrees: number): V3 => {
  const [c, s] = [Math.cos(degrees * RAD), Math.sin(degrees * RAD)]
  return [x * c - y * s, x * s + y * c, z]
}

/** A stop of a tuck at every share of a flight, 0 at its ends. */
const tucked = (tucks: Tuck[], get: (tuck: Tuck) => number | undefined, ends: [number, number]) => {
  const between = tucks.flatMap((tuck): Stops[number][] => {
    const value = get(tuck)
    return value === undefined ? [] : [[tuck.at, value]]
  })
  // The loop of `flow` closes long after the flight.
  return flow([[0, ends[0]], ...between, [1, ends[1]], [2, ends[1]], [9, ends[0]]], 10)
}

const HANDS: Movement = { handsOnChest: true, onBall: ['L', 'R'], keys: [] }

/** The pose of a jump at every frame. */
export function jumping(jump: Jump): (f: number) => Pose {
  const { frames, flights, pelvis = 0.75, out = 0.24 } = jump
  const curve = (stops: Stops | undefined, usual?: number) => curveOf(stops, frames, usual)
  const weight = {
    x: weighted(jump.weight.x, flights, frames, 0),
    y: weighted(jump.weight.y ?? [[0, 0]], flights, frames, 0),
    z: weighted(jump.weight.z, flights, frames, GRAVITY),
  }
  const middle = (f: number): V3 => [weight.x(f), weight.y(f), weight.z(f)]
  const walk = { L: walked(jump.L, frames), R: walked(jump.R, frames) }
  const [yaw, ahead, lean] = [curve(jump.yaw), curve(jump.ahead), curve(jump.lean)]
  const [look, reach] = [curve(jump.look, 4), curve(jump.reach, 0.48)]
  const arms: Record<Side, Curve> =
    'L' in jump.arms
      ? { L: curve(jump.arms.L), R: curve(jump.arms.R) }
      : { L: curve(jump.arms), R: curve(jump.arms) }

  // In the air a foot goes along with the weight and turns with the hips, from how it left the floor to
  // how it lands.
  const flying = flights.map(({ leave, land, ...tucks }) => {
    const way = (k: Side) => {
      const [from, to] = [walk[k](leave), walk[k](land)]
      const local = (foot: Step, f: number) =>
        about(sub([foot.x, foot.y, foot.z], middle(f)), -yaw(f))
      const [a, b] = [local(from, leave), local(to, land)]
      const [turnA, turnB] = [from.toward - yaw(leave), to.toward - yaw(land)]
      const list = tucks[k] ?? []
      const [forward, up] = [
        tucked(list, (tuck) => tuck.ahead, [0, 0]),
        tucked(list, (tuck) => tuck.up, [0, 0]),
      ]
      const heel = tucked(list, (tuck) => tuck.heel, [from.heel, to.heel])
      return (f: number): Step => {
        const u = (f - leave) / (land - leave)
        const eased = u * u * (3 - 2 * u)
        const [x, y, z] = add(lerp(a, b, eased), [-forward(u), 0, up(u)])
        const place = add(middle(f), about([x, y, z], yaw(f)))
        return {
          x: place[0],
          y: place[1],
          z: place[2],
          heel: heel(u),
          toward: yaw(f) + turnA + (turnB - turnA) * u,
        }
      }
    }
    return { leave, land, L: way('L'), R: way('R') }
  })

  return (f) => {
    const air = flying.find(({ leave, land }) => f > leave && f < land)
    const on = sides((_, k): Foot => {
      const { x, y, z, heel, toward } = (air ?? walk)[k](f)
      return rolling({ ball: [x, y, z], toward }, heel)
    })
    const ways = { yaw: yaw(f), pitch: lean(f) }
    const low = { yaw: ways.yaw, pitch: ways.pitch * pelvis }
    const chest = { yaw: ways.yaw + ahead(f), pitch: ways.pitch }
    const { f: front, l: left, u: up } = frameOf(chest)
    const arm = (k: Side) => {
      const angle = arms[k](f) * RAD
      return { ahead: Math.sin(angle), down: Math.cos(angle), side: k === 'L' ? 1 : -1 }
    }
    const [armL, armR] = [arm('L'), arm('R')]
    const hand = ({ ahead: a, down, side }: typeof armL): V3 => [
      reach(f) * a,
      side * out,
      -reach(f) * down,
    ]
    const elbow = ({ ahead: a, down, side }: typeof armL): V3 =>
      add(add(add([0, 0, 0], front, -down), left, side * 0.4), up, -a)
    const at = (hip: V3): Pose => ({
      hip,
      pelvis: low,
      chest,
      face: { yaw: chest.yaw, pitch: look(f) + ways.pitch * 0.4 },
      ...feet(on),
      knees: kneesOver(hip, low, on),
      hands: { L: hand(armL), R: hand(armR) },
      elbows: { L: elbow(armL), R: elbow(armR) },
    })
    const goal = middle(f)
    let hip: V3 = [goal[0], goal[1], goal[2] - 0.1]
    for (let i = 0; i < 6; i += 1) {
      const body = perform({ ...HANDS, keys: [{ t: 0, ...at(hip) }] }, 0)
      hip = add(hip, sub(goal, weightOf(body)), 1.15)
    }
    if (!air) {
      // Never higher than the legs are long.
      const { l } = frameOf(low)
      for (const [k, side] of [['L', 1] as const, ['R', -1] as const]) {
        const [x, y, z] = sub(on[k].ankle, add(hip, l, HIP * side))
        const most = Math.sqrt(Math.max(0, LEG ** 2 - x ** 2 - y ** 2))
        if (-z > most) hip = [hip[0], hip[1], hip[2] - (-z - most)]
      }
    }
    return at(hip)
  }
}

/** The toes bend on the top of the box too, instead of going into it. */
function onBox(body: Body, { min, max }: Extract<Gear, { kind: 'box' }>): Body {
  const leg = (k: Side) => {
    const { shoe, ...limb } = body.legs[k]
    const [x, , z] = ballOfFoot(shoe)
    const above = x > min[0] && x < max[0] && z > max[2]
    return { ...limb, shoe: above ? bendToes(shoe, max[2]) : shoe }
  }
  return { ...body, legs: { L: leg('L'), R: leg('R') } }
}

/** The body of a jump at every loop time, for a scene. With `half` the first so many frames are half of
 * the loop, and the second half is the same with left and right changed over, for a figure that turns
 * about the yaw `facing`. Then `frames` of the jump has to be far more: nothing loops within a half. */
export function jumped(
  jump: Jump,
  { box, half }: { box?: Gear; half?: { frames: number; facing: number } } = {},
): (t: number) => Body {
  const pose = jumping(jump)
  const movement: Movement = { ...HANDS, gear: box && (() => [box]) }
  return (t) => {
    const second = half !== undefined && t % 1 >= 0.5
    const frame = half ? ((t * 2) % 1) * half.frames : (t % 1) * jump.frames
    const key: Key = { t: 0, ...pose(frame) }
    const keys = [second ? mirrored(key, HANDS, half.facing) : key]
    const body = perform({ ...movement, keys }, 0)
    return box?.kind === 'box' ? onBox(body, box) : body
  }
}
