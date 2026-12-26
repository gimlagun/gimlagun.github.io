// What the fast exercises with a ball or two dumbbells share: movements timed in seconds, a ball that
// flies, and the floor part of a burpee with the hands on dumbbells. Figures face -x.
import { MANNEQUIN } from '@/lib/exerciseAnimation'
import {
  add,
  cross,
  frameOf,
  HIP,
  lerp,
  RAD,
  sub,
  unit,
  type Body,
  type Gear,
  type V3,
} from './body'
import type { Camera } from './draw'
import { heldDumbbell, layers } from './overhead'
import type { Key } from './perform'
import { feet, kneesOver, onToes, sides, SPINE, spot, type Foot, type Pose } from './poses'
import { hangs } from './rows'
import type { CharacterScene } from './scene'

/** The app shows this many frames in a second. */
export const FPS = 24

export type Stops = readonly (readonly [second: number, value: number])[]
/** A value that flows through its stops and only halts where it turns round or two stops are alike. It
 * loops after `period` seconds. */
export function flow(stops: Stops, period: number): (s: number) => number {
  const count = stops.length
  const at = (i: number) => {
    const [s, value] = stops[((i % count) + count) % count] as Stops[number]
    return [s + period * Math.floor(i / count), value] as const
  }
  const slope = (i: number) => (at(i + 1)[1] - at(i)[1]) / (at(i + 1)[0] - at(i)[0])
  const tangent = (i: number) => {
    const [a, b] = [slope(i - 1), slope(i)]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  }
  return (s) => {
    const i = stops.findLastIndex(([time]) => time <= s)
    const [[s0, v0], [s1, v1]] = [at(i), at(i + 1)]
    const h = s1 - s0
    const u = (s - s0) / h
    const [u2, u3] = [u * u, u * u * u]
    return (
      v0 * (2 * u3 - 3 * u2 + 1) +
      v1 * (3 * u2 - 2 * u3) +
      h * (tangent(i) * (u3 - 2 * u2 + u) + tangent(i + 1) * (u3 - u2))
    )
  }
}

/** Keys for every frame between two moments, in seconds. */
export const frames = (
  period: number,
  make: (s: number) => Pose,
  from = 0,
  to = period - 1 / FPS,
): Key[] =>
  Array.from({ length: Math.round((to - from) * FPS) + 1 }, (_, i) => {
    const s = from + i / FPS
    return { t: s / period, ...make(s) }
  })

// ---------------------------------------------------------------- A ball that flies

const GRAVITY = 9.81
/** Where the ball is at one moment: in the hands or at a place. After `lies` it stays there until the
 * next stop, otherwise it flies on. */
export type Bounce = { s: number; at: 'hands' | V3; lies?: true }

/** The scene with a ball that leaves the hands at the first stop and is back in them at the last one. In
 * between it falls as things do. */
export function thrown(
  scene: CharacterScene,
  period: number,
  stops: readonly Bounce[],
): CharacterScene {
  const place = ({ s, at }: Bounce): V3 =>
    at === 'hands' ? (scene.body(s / period).ball ?? [0, 0, 0]) : at
  const places = stops.map(place)
  return {
    ...scene,
    body: (t) => {
      const body = scene.body(t)
      const s = t * period
      const i = stops.findLastIndex((stop) => stop.s <= s)
      const [from, to] = [stops[i], stops[i + 1]]
      const [a, b] = [places[i], places[i + 1]]
      if (!from || !to || !a || !b) return body
      if (from.lies) return { ...body, ball: a }
      const long = to.s - from.s
      const u = (s - from.s) / long
      const up = (GRAVITY / 2) * long ** 2 * u * (1 - u)
      return { ...body, ball: add(lerp(a, b, u), [0, 0, up]) }
    },
  }
}

/** How far behind everything else the wall is painted, in metres. */
const BEHIND = 4
/** A wall with its face at this x, wide enough to be seen as one from a small negative yaw: from there
 * the viewer sees the side that the ball hits. `mark` is the height of a line to aim at. */
export function targetWall(face: number, height: number, mark?: number): Gear[] {
  const wall: Gear = {
    kind: 'slab',
    a: [face - 0.03, 0.03, 0],
    b: [face - 0.03, 0.03, height],
    across: [0, 1, 0],
    wide: 1.1,
    thick: 0.06,
    tone: 'ground',
    back: BEHIND,
    name: 'wall',
  }
  if (mark === undefined) return [wall]
  const line: Gear = {
    kind: 'box',
    min: [face - 0.01, -0.22, mark - 0.03],
    max: [face, 0.28, mark + 0.03],
    back: BEHIND - 0.1,
    name: 'mark',
  }
  return [wall, line]
}

// ---------------------------------------------------------------- The floor with two dumbbells

/** The dumbbells stand at x = 0, this far from the middle: the chest fits between them. */
const APART = 0.215
/** The wrist over a dumbbell that lies on the floor. */
const WRIST = 0.085
/** Beside the dumbbells, clear of their ends. */
const BESIDE = sides((_, k) => spot(k, -0.01, { out: 0.35, toesOut: 11 }))
const LEG = MANNEQUIN.thigh + MANNEQUIN.shin - 0.002
/** The shoulders are a little ahead of the hands. */
const AHEAD = 0.07
/** The neck over long arms. */
const TOP = WRIST + hangs(APART, AHEAD)

/** Leaning over the dumbbells with a flat back, before they leave the floor. */
export const SET = { lean: 68, height: TOP - SPINE * Math.cos(68 * RAD), neck: -AHEAD }

const onFloor = sides((side): V3 => [0, side * APART, WRIST])

/** Hands on the dumbbells and feet wide. At `down` 0 the arms are long and at 1 the chest touches the
 * floor. The feet roll forward on their balls meanwhile. */
export function dumbbellPlank(down: number, wide = 0.24): Pose {
  const leg = Math.sqrt(LEG ** 2 - (wide - HIP) ** 2)
  const line = leg + SPINE
  const foot = (x: number, heel: number) =>
    sides((_, k) => onToes(spot(k, x, { out: wide, toesOut: 0 }), heel))
  const at = (x: number, share: number) => {
    const on = foot(x, 68 + 12 * share)
    const [ax, , az] = on.L.ankle
    const slope = Math.asin((TOP + (0.142 - TOP) * share - az) / line)
    return { on, ax, az, slope }
  }
  // Where the balls of the feet have to be for shoulders just past the hands on long arms.
  const start = at(0, 0)
  const ball = SET.neck + line * Math.cos(start.slope) - start.ax
  const { on, ax, az, slope } = at(ball, down)
  const trunk = { pitch: 90 - slope / RAD }
  const { f, u } = frameOf(trunk)
  const elbow = add(add([0, 0, 0], u, -1), f, -0.3)
  return {
    hip: [ax - leg * Math.cos(slope), 0, az + leg * Math.sin(slope)],
    pelvis: trunk,
    chest: trunk,
    face: { pitch: trunk.pitch - 18 },
    ...feet(on),
    knees: sides(() => [-0.3, 0, -1]),
    hands: onFloor,
    elbows: sides((side) => [elbow[0], side * 0.6, elbow[2]]),
  }
}

type Stand = {
  /** Of the flat back, in degrees. */
  lean: number
  /** Of the hips. */
  height: number
  /** Where the neck is along x. The middle of the feet is at 0.04. */
  neck: number
  /** The arms in space: 0 hangs down from the shoulders, 90 is ahead and 180 overhead. */
  arms: number
  /** From the shoulders to the wrists, seen from the side. */
  reach: number
  /** From the middle to each wrist. */
  out: number
}
/** Standing with the feet beside the dumbbells, or leaning over them. */
export function besideDumbbells({ lean, height, neck, arms, reach, out }: Stand): Pose {
  const trunk = { pitch: lean }
  const { u } = frameOf(trunk)
  const hip: V3 = [neck - SPINE * u[0], 0, height]
  const on = sides((_, k): Foot => onToes(BESIDE[k], 0))
  const [forward, down] = [Math.sin(arms * RAD), Math.cos(arms * RAD)]
  const shoulders = height + SPINE * u[2]
  return {
    hip,
    pelvis: trunk,
    chest: trunk,
    face: { pitch: lean * 0.6 },
    ...feet(on),
    knees: kneesOver(hip, trunk, on),
    hands: sides((side) => [neck - reach * forward, side * out, shoulders - reach * down]),
    elbows: sides((side) => [down, side * 0.6, -forward]),
  }
}
/** The arms of `SET`, with the dumbbells still on the floor. */
export const SET_ARMS = {
  arms: Math.atan2(SET.neck, TOP - WRIST) / RAD,
  reach: Math.hypot(SET.neck, TOP - WRIST),
  out: APART,
}

/** The jump between `SET`, at 0, and the plank, at 1. The hands stay on the dumbbells. */
export function hopped(share: number, wide?: number): Pose {
  const [near, far] = [besideDumbbells({ ...SET, ...SET_ARMS }), dumbbellPlank(0, wide)]
  const up = 4 * share * (1 - share)
  const mix = (a: number, b: number) => a + (b - a) * share
  const trunk = { pitch: mix(near.chest.pitch ?? 0, far.chest.pitch ?? 0) + 15 * up }
  const neck: V3 = [SET.neck, 0, TOP - 0.01 * up]
  const balls = sides((_, k) => {
    // Back from the ankles, the only thing that the poses tell.
    const from = BESIDE[k].ball
    const plankHeel = onToes({ ball: [0, 0, 0], toward: 0 }, 68).ankle
    const to = sub(far.feet[k], plankHeel)
    const ball = lerp(from, to, share)
    return { ball: [ball[0], ball[1], 0.1 * up] as V3, toward: BESIDE[k].toward * (1 - share) }
  })
  const hip = add(neck, frameOf(trunk).u, -SPINE)
  const on = sides((_, k) => onToes(balls[k], Math.min(68, 90 * share)))
  return {
    hip,
    pelvis: trunk,
    chest: trunk,
    face: { pitch: mix(near.face?.pitch ?? 0, far.face?.pitch ?? 0) },
    ...feet(on),
    knees: kneesOver(hip, trunk, on),
    hands: onFloor,
    elbows: sides((side) => [1, side * 0.6, 0]),
  }
}

/** Two dumbbells with the palms facing each other. They lie along x on the floor and stay square to the
 * forearms in the air. */
export function facingDumbbells(camera: Camera) {
  const { at, depth, hand } = layers(camera)
  return (body: Pick<Body, 'arms' | 'legs'>): Gear[] => {
    const { arms, legs } = body
    const pair = (['L', 'R'] as const).flatMap((k) => {
      const { mid, end } = arms[k]
      const square = unit(cross([0, 1, 0], sub(mid, end)))
      const low = Math.max(0, Math.min(1, (0.3 - end[2]) / 0.18))
      return heldDumbbell(camera, body, k, unit(lerp(square, [1, 0, 0], low)))
    })
    // The near foot lands beside its dumbbell: the end that lies toward it is under the shin all the way.
    const [shin, near] = [depth(lerp(legs.L.mid, legs.L.end, 0.5)), hand(body, 'L')]
    const lands = arms.L.end[2] < 0.1 && shin > near && shin < near + 0.25
    return pair.map((item, i) => (lands && i === 1 ? at(item, shin + 0.004) : item))
  }
}
