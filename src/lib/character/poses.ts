// Shared pieces of authored movements: feet, starting poses, hands, and the second half of a loop.
// Poses face -x with their left side nearest to the viewer. Lying on the back or on a side, the head
// is to the left. `turned` makes a pose face another way.
import { MANNEQUIN, skeletonAt } from '@/lib/exerciseAnimation'
import {
  add,
  cross,
  dot,
  footOnBall,
  frameOf,
  HIP,
  lerp,
  PAINT,
  RAD,
  SHOULDER,
  SOLE,
  spin,
  sub,
  unit,
  type Body,
  type Gear,
  type Side,
  type Turn,
  type V3,
} from './body'
import { projector, type Camera } from './draw'
import { equip } from './equipment'
import { MAT } from './equipment/furniture'
import type { LiftHints, View } from './equipment/types'
import { dumbbell } from './equipment/weights'
import { dense, ease } from './keys'
import { perform, type Key, type Movement } from './perform'
import { animationOf, type CharacterScene } from './scene'

type Both<T> = Record<Side, T>
type Hands = Pick<Key, 'hands' | 'elbows'>
/** A key without its time. Poses that do not hold on to anything leave the hands out too. */
export type Pose = Omit<Key, 't'>
type Stand = Omit<Pose, 'hands'>

/** The leg and arm lengths that still leave a trace of a bend. */
const LEG = MANNEQUIN.thigh + MANNEQUIN.shin - 0.002
const ARM = MANNEQUIN.upperArm + MANNEQUIN.forearm - 0.003
/** From the hips to the neck. */
export const SPINE = 2 * MANNEQUIN.torsoSegment
/** Wrist over a flat palm, and ankle over laces that lie on the floor. */
const WRIST = 0.045
const LACES = 0.04

/** One value per side, for figures that face -x: `side` is -1 for the left, nearest to the viewer. */
export const sides = <T>(make: (side: 1 | -1, k: Side) => T): Both<T> => ({
  L: make(-1, 'L'),
  R: make(1, 'R'),
})

// ---------------------------------------------------------------- Mirror and turn

/** The same key after a change of all its places, directions and turns. */
function changed(
  key: Key,
  { handsOnChest }: Pick<Movement, 'handsOnChest'>,
  place: (p: V3) => V3,
  turn: (turn: Turn) => Turn,
  flip: boolean,
): Key {
  const pair = <T>({ L, R }: Both<T>, make: (value: T) => T): Both<T> =>
    flip ? { L: make(R), R: make(L) } : { L: make(L), R: make(R) }
  const way = (value: V3 | Both<V3>) => (Array.isArray(value) ? place(value) : pair(value, place))
  const onChest = ([f, l, u]: V3): V3 => [f, flip ? -l : l, u]
  const { face, elbows, instep, heels, tuck, ball } = key
  return {
    ...key,
    hip: place(key.hip),
    pelvis: turn(key.pelvis),
    chest: turn(key.chest),
    hands: pair(key.hands, handsOnChest ? onChest : place),
    feet: pair(key.feet, place),
    toes: pair(key.toes, place),
    knees: way(key.knees),
    ...(face && { face: turn(face) }),
    ...(elbows && { elbows: way(elbows) }),
    ...(instep && { instep: way(instep) }),
    ...(heels && { heels: pair({ L: heels.L ?? 0, R: heels.R ?? 0 }, (heel) => heel) }),
    ...(tuck && { tuck: pair(tuck, (value) => value) }),
    ...(Array.isArray(ball) && { ball: place(ball) }),
  }
}

/** A key with left and right changed over, for a figure whose `yaw` is about `facing`. */
export function mirrored(key: Key, movement: Pick<Movement, 'handsOnChest'>, facing = 0): Key {
  const { l } = frameOf({ yaw: facing })
  const turn = ({ yaw = 0, pitch = 0, roll = 0, twist = 0 }: Turn): Turn => ({
    yaw: 2 * facing - yaw,
    pitch,
    roll: -roll,
    twist: -twist,
  })
  return changed(key, movement, (p) => add(p, l, -2 * dot(p, l)), turn, true)
}

/** Completes a movement whose keys only cover the first half of the loop, for one side: the second
 * half is the same to the other side. `facing` is the yaw that the figure turns about. */
export const bothSides = (movement: Movement, facing = 0): Movement => ({
  ...movement,
  keys: [
    ...movement.keys,
    ...movement.keys.map((key) => ({ ...mirrored(key, movement, facing), t: key.t + 0.5 })),
  ],
})

/** A pose that faces `yaw` instead of -x: 90 faces the viewer. It turns about the origin. */
export function turned<K extends Pose>(
  pose: K,
  yaw: number,
  movement: Pick<Movement, 'handsOnChest'> = {},
): K {
  const place = ([x, y, z]: V3): V3 => {
    const [c, s] = [Math.cos(yaw * RAD), Math.sin(yaw * RAD)]
    return [x * c - y * s, x * s + y * c, z]
  }
  const turn = (old: Turn) => ({ ...old, yaw: (old.yaw ?? 0) + yaw })
  // A pose without a time stays without one: `dense` would lose its own.
  const { t, ...moved } = changed({ t: 0, ...pose }, movement, place, turn, false)
  return { ...pose, ...moved, ...('t' in pose && { t }) } as K
}

// ---------------------------------------------------------------- Feet

/** Where a foot belongs: the place of its ball on the floor (or in the air, or on a box at that
 * height) and the way it points, in degrees like `yaw`: 0 is -x, 90 is toward the viewer. */
export type Spot = { ball: V3; toward: number }
/** A foot in one position. `feet` puts two of them in a key. */
export type Foot = { at: V3; toes: V3; instep: V3; heel: number; ankle: V3 }

/** A place for one foot of a figure that faces -x: its ball at `x`, `out` from the middle and at the
 * height `z`. */
export function spot(k: Side, x: number, { z = 0, out = 0.1, toesOut = 4.6 } = {}): Spot {
  const side = k === 'L' ? -1 : 1
  return { ball: [x, side * out, z], toward: -side * toesOut }
}

const pointing = (toward: number) => frameOf({ yaw: toward }).f

/** On the ball, with the heel this many degrees up. 0 is flat, below 0 lifts the toes. */
export function onToes({ ball, toward }: Spot, heel: number): Foot {
  const { ankle, d, up } = footOnBall(ball, pointing(toward), heel)
  return { at: ankle, toes: d, instep: up, heel, ankle }
}

/** The whole sole down. In the air it stays level. */
export const flat = (spot: Spot): Foot => onToes(spot, 0)

/** The heel stays where it is when the foot is flat on `spot`, and the toes come up by `up` degrees.
 * They may turn `toward` another side meanwhile. */
export function onHeel(spot: Spot, up: number, toward = spot.toward): Foot {
  const heel: V3 = add(flat(spot).ankle, pointing(spot.toward), -0.06)
  const [d, top] = spin(pointing(toward), [0, 0, 1], up * RAD)
  const ankle = add(add([heel[0], heel[1], spot.ball[2] + SOLE], d, 0.06), top, 0.075)
  return { at: ankle, toes: d, instep: top, heel: 0, ankle }
}

/** The top of the foot on the floor and the sole up, as in kneeling. */
export function onLaces({ ball, toward }: Spot): Foot {
  const d = pointing(toward)
  const ankle = add(add(ball, d, -0.1), [0, 0, 1], LACES)
  return { at: ankle, toes: d, instep: [0, 0, -1], heel: 0, ankle }
}

/** Like `onToes`, for a foot named in `onBall` of the movement: its ball stays in place exactly while
 * the heel moves between keys. */
export const rolling = (spot: Spot, heel = 0): Foot => ({
  ...onToes(spot, heel),
  at: spot.ball,
  toes: pointing(spot.toward),
  instep: [0, 0, 1],
})

/** Two feet, as a key wants them. */
export const feet = ({ L, R }: Both<Foot>) => ({
  feet: { L: L.at, R: R.at },
  toes: { L: L.toes, R: R.toes },
  instep: { L: L.instep, R: R.instep },
  heels: { L: L.heel, R: R.heel },
})

/** Places for two feet. `width` is between the ankles, `stagger` how far the left one is in front, `x`
 * the middle between the ankles and `toesOut` in degrees. */
export function stance({ width = 0.22, stagger = 0, toesOut = 5, x = 0 } = {}): Both<Spot> {
  return sides((side) => {
    const toward = -side * toesOut
    const ankle: V3 = [x + (side * stagger) / 2, (side * width) / 2, 0]
    return { ball: add(ankle, pointing(toward), 0.1), toward }
  })
}

/** `knees` for a key: each knee over the line of its foot, as near as the leg can bring it. */
export function kneesOver(hip: V3, pelvis: Turn, { L, R }: Both<Foot>): Both<V3> {
  const { l } = frameOf(pelvis)
  const knee = (foot: Foot, out: 1 | -1): V3 => {
    const root = add(hip, l, HIP * out)
    const ahead = unit([foot.toes[0], foot.toes[1], 0])
    const along = unit(sub(foot.ankle, root))
    const { thigh, shin } = MANNEQUIN
    const d = Math.min(Math.hypot(...sub(foot.ankle, root)), thigh + shin - 0.001)
    const x = (thigh ** 2 - shin ** 2 + d * d) / (2 * d)
    const bent = Math.sqrt(thigh ** 2 - x * x)
    // The knee is on a circle about the line from hip to ankle. Where does it cross the foot's plane?
    const beside: V3 = [-ahead[1], ahead[0], 0]
    const off = dot(sub(add(root, along, x), foot.ankle), beside)
    const across = unit(add(beside, along, -dot(beside, along)))
    const front = unit(cross(across, along))
    const share = Math.max(-0.7, Math.min(0.7, -off / (bent * dot(across, beside))))
    const forward = Math.sign(dot(front, ahead)) * Math.sqrt(1 - share * share)
    return add(add([0, 0, 0], across, share), front, forward)
  }
  return { L: knee(L, 1), R: knee(R, -1) }
}

// ---------------------------------------------------------------- Starting poses
// Hands that lie on the floor need `fingers` in the movement, and hands on a bar `grips`.

/** From the hips to the neck, for a pelvis and a chest at these leans. */
export function spine(pelvis: Turn, chest: Turn): V3 {
  const [low, high] = [frameOf(pelvis).u, frameOf(chest).u]
  const lower = unit(add(low, unit(add(low, high))))
  return add(add([0, 0, 0], lower, SPINE / 2), high, SPINE / 2)
}

export type Squat = {
  /** Flat feet from `stance`, or feet in any other position. */
  on: Both<Spot | Foot>
  /** Of the hips. As high as the legs reach when left out; about 0.42 has the thighs level. */
  height?: number
  /** Of the chest, in degrees. */
  lean?: number
  /** Of the pelvis. A flat back in a hinge leans as much as the chest; a squat a little less. */
  pelvis?: number
  /** The point that stays over the middle of the feet, from the neck: forward and up along the chest.
   * With a barbell that is the bar. */
  over?: readonly [forward: number, up: number]
}
/** Standing, squatting or hinging. The hips go back as far as it takes to stay in balance. */
export function squat(options: Squat): Stand {
  const { on, height = Infinity, lean = 0, pelvis = lean * 0.7, over = [0.045, 0] } = options
  const both = sides((_, k) => {
    const foot = on[k]
    return 'at' in foot ? foot : flat(foot)
  })
  const [low, chest] = [{ pitch: pelvis }, { pitch: lean }]
  const { f, u } = frameOf(chest)
  const load = add(add(spine(low, chest), f, over[0]), u, over[1])
  const x = lerp(both.L.ankle, both.R.ankle, 0.5)[0] - 0.05 - load[0]
  const reach = ({ ankle }: Foot, side: 1 | -1) =>
    ankle[2] + Math.sqrt(LEG ** 2 - (ankle[0] - x) ** 2 - (ankle[1] - side * HIP) ** 2)
  const hip: V3 = [x, 0, Math.min(height, reach(both.L, -1), reach(both.R, 1))]
  return { hip, pelvis: low, chest, ...feet(both), knees: kneesOver(hip, low, both) }
}

/** The keys of a squat: down, a short stop, up and a moment tall. The chest leans from
 * `tall` to `lean`. `hands` may follow how far down the figure is, from 0 to 1; its elbows lean along
 * with the chest. */
export function squats({
  on = stance({ width: 0.36, toesOut: 14 }),
  height = 0.42,
  tall = 0,
  lean = 28,
  pelvis = 0.7,
  over,
  tempo = [
    [0.02, 0],
    [0.44, 1],
    [0.54, 1],
    [0.94, 0],
  ],
  hands,
}: Omit<Squat, 'on' | 'pelvis'> & {
  on?: Both<Spot>
  tall?: number
  /** Lean of the pelvis as a share of that of the chest. */
  pelvis?: number
  /** Stops for `ease` of how far down the figure is. */
  tempo?: [number, number][]
  hands: (depth: number, lean: number) => Hands
}): Key[] {
  const at = (chest: number, hip?: number) =>
    squat({ on, height: hip, lean: chest, pelvis: chest * pelvis, over })
  const top = at(tall).hip[2]
  return dense(36, (t) => {
    const down = ease(tempo, t)
    const now = tall + (lean - tall) * down
    return {
      ...at(now, top + (height - top) * down),
      face: { pitch: now * 0.4 },
      ...leaning(hands(down, now), now),
    }
  })
}

/** Upright on the knee of one side, with the other foot flat in front. */
export function halfKneeling({ front = 'L' as Side, lean = 0, width = 0.22 } = {}): Stand {
  const both = sides((side, k) => {
    const y = (side * width) / 2
    return k === front
      ? flat({ ball: [-0.5, y, 0], toward: 0 })
      : onToes({ ball: [0.46, side * HIP, 0], toward: 0 }, 68)
  })
  const hip: V3 = [0, 0, 0.468]
  return {
    hip,
    pelvis: { pitch: lean },
    chest: { pitch: lean },
    ...feet(both),
    knees: sides((_, k) => (k === front ? [-1, 0, 0.3] : [-1, 0, -1])),
  }
}

/** On hands and knees, with the hands under the shoulders and the back level. */
export function allFours({ width = 0.36 } = {}): Pose {
  const hip: V3 = [0, 0, 0.468]
  const chest = { pitch: 77 }
  const neck = add(hip, spine(chest, chest))
  return {
    hip,
    pelvis: chest,
    chest,
    face: { pitch: 60 },
    ...feet(sides((side) => onLaces({ ball: [0.53, side * HIP, 0], toward: 180 }))),
    knees: [-1, 0, -1],
    hands: sides((side) => [neck[0], (side * width) / 2, WRIST]),
    elbows: sides((side) => [1, side * 0.4, 0]),
  }
}

/** Straight from the shoulders to the balls of the feet, face down. The feet and the hands stay where
 * they are for every `shoulders`, the height of the neck over the hands: that makes a push-up. `hands`
 * and `toes` are the heights of what they stand on. */
export function plank({
  forearms = false,
  hands = 0,
  toes = 0,
  width = 0.4,
  shoulders = Infinity,
} = {}): Pose {
  const aside = width / 2 - SHOULDER
  const full = forearms ? 0.325 : WRIST + Math.sqrt(ARM ** 2 - aside ** 2)
  const both = sides((side) => onToes({ ball: [0.8, side * HIP, toes], toward: 0 }, 72))
  const [ax, , az] = both.L.ankle
  const long = SPINE + LEG
  const slope = (up: number) => Math.asin((hands + Math.min(up, full) - az) / long)
  const [top, now] = [slope(full), slope(shoulders)]
  const body = { pitch: 90 - now / RAD }
  const wrist = ax - long * Math.cos(top) - (forearms ? MANNEQUIN.forearm : 0)
  return {
    hip: [ax - LEG * Math.cos(now), 0, az + LEG * Math.sin(now)],
    pelvis: body,
    chest: body,
    face: { pitch: body.pitch - 12 },
    ...feet(both),
    knees: [-0.3, 0, -1],
    hands: sides((side) => [wrist, (side * width) / 2, hands + WRIST]),
    elbows: sides((side) => (forearms ? [0.3, 0, -1] : [1, side * 0.6, 0])),
  }
}

/** On the back, head to the left. With `bent` knees the feet stand flat, this far from the hips. */
export function onBack({ bent = 0, width = 0.2 } = {}): Stand {
  const lying = { yaw: 180, pitch: -90 }
  // Lying this way the left side is the far one.
  const both = sides((side): Foot => {
    const y = (side * width) / 2
    if (bent) return flat({ ball: [bent + 0.1, y, 0], toward: 180 })
    const ankle: V3 = [LEG, y, 0.075]
    return { at: ankle, toes: [0.25, 0, 1], instep: [-1, 0, 0.25], heel: 0, ankle }
  })
  return {
    hip: [0, 0, 0.11],
    pelvis: lying,
    chest: lying,
    ...feet({ L: both.R, R: both.L }),
    knees: [bent ? 0.2 : 0, 0, 1],
  }
}

/** One value per side for a figure on its back, head to the left: its left side is the far one. */
export const lyingSides = <T>(make: (side: 1 | -1) => T): Both<T> => ({ L: make(1), R: make(-1) })
/** The turn of a figure on its back, head to the left. */
export const LYING: Turn = { yaw: 180, pitch: -90 }
/** A flat foot of a figure on its back, with the ankle at `x`. */
export const lyingFoot = (x: number, y: number) => flat({ ball: [x + 0.1, y, 0], toward: 180 })

/** Where the neck lies in a bridge. */
const BRIDGE_NECK = -0.46
/** For `lyingFoot`: the shins are upright at the top of a bridge. */
export const BRIDGE_FEET = 0.288

/** On the back with the shoulders, the head and the arms on the floor. At `lift` 1 shoulders, hips and
 * knees are in one line for feet at `ankle`; `arch` has the hips that many degrees higher. `slope` is
 * that of the back, in radians. Wrap the scene in `headDown`. */
export function bridge(on: Both<Foot>, lift: number, { arch = 0, ankle = on.R.ankle } = {}) {
  const neck: V3 = [BRIDGE_NECK, 0, 0.115 - 0.025 * lift]
  const line = SPINE + MANNEQUIN.thigh
  const [x, z] = [ankle[0] - neck[0], ankle[2] - neck[2]]
  const far = Math.hypot(x, z)
  const share = (line ** 2 - MANNEQUIN.shin ** 2 + far ** 2) / (2 * far * line)
  const slope = (Math.atan2(z, x) + Math.acos(Math.min(1, share))) * lift + arch * RAD
  const turn = { yaw: 180, pitch: -90 - slope / RAD }
  const hip = add(neck, [Math.cos(slope), 0, Math.sin(slope)], SPINE)
  const pose: Pose = {
    hip,
    pelvis: turn,
    chest: turn,
    face: { yaw: 180, pitch: -82 },
    ...feet(on),
    knees: [0.4, 0, 1],
    hands: lyingSides((side) => [BRIDGE_NECK + 0.5, side * 0.27, WRIST]),
    elbows: lyingSides((side) => [0, side, 0.1]),
  }
  return { pose, slope, hip }
}

/** Face down in one line, arms ahead. `lift` floats the arms, the chest and the legs off the floor. */
export function faceDown(lift = 0): Pose {
  const hip: V3 = [0, 0, 0.115]
  const [pelvis, chest] = [{ pitch: 89 - 2 * lift }, { pitch: 87 - 11 * lift }]
  const [low, high] = [frameOf(pelvis).u, frameOf(chest).u]
  const neck = add(add(hip, low, SPINE / 2), high, SPINE / 2)
  const legs = (-5.2 + 12.2 * lift) * RAD
  const along: V3 = [Math.cos(legs), 0, Math.sin(legs)]
  const top: V3 = [Math.sin(legs), 0, -Math.cos(legs)]
  const arms = (-9 + 18 * lift) * RAD
  const reach: V3 = [-Math.cos(arms), 0, Math.sin(arms)]
  return {
    hip,
    pelvis,
    chest,
    // At the floor.
    face: { pitch: 86 - 4 * lift },
    ...feet(
      sides((side): Foot => {
        const ankle = add([hip[0], side * 0.1, hip[2]], along, LEG)
        return { at: ankle, toes: along, instep: top, heel: 0, ankle }
      }),
    ),
    knees: [0, 0, -1],
    hands: sides((side) => add([neck[0], side * (SHOULDER + 0.07), neck[2]], reach, ARM)),
    elbows: sides((side) => [0, side, 0.2]),
  }
}

/** On the knees on a `mat`, in one line from there to the head, leaning forward by `lean` degrees. */
export function kneeling(lean = 0): Stand {
  const turn = { pitch: lean }
  return {
    hip: add([0, 0, MAT + PAINT.thigh[1]], frameOf(turn).u, MANNEQUIN.thigh),
    pelvis: turn,
    chest: turn,
    // The shins and the laces lie on the mat.
    ...feet(sides((side) => onLaces({ ball: [0.53, side * HIP, MAT], toward: 180 }))),
    knees: [-1, 0, -1],
  }
}

/** On the back on a bench, head to the left and feet flat on the floor beside it. `incline` is how many
 * degrees the head end is up, and `tuck` how far the chin is down. */
export function lying({
  hip = [0, 0, 0.55] as V3,
  incline = 0,
  ankles = 0.42,
  width = 0.42,
  tuck = 8,
} = {}) {
  const back: Turn = { yaw: 180, pitch: incline - 90 }
  const foot = lyingSides((side) =>
    flat({ ball: [ankles + 0.1, (side * width) / 2, 0], toward: 180 + side * 8 }),
  )
  return {
    hip,
    pelvis: back,
    chest: back,
    face: { yaw: 180, pitch: incline - 90 + tuck },
    ...feet(foot),
    knees: kneesOver(hip, back, foot),
  } satisfies Stand
}

/** `lying` on the floor, with the knees up. */
export const lyingOnFloor = () => lying({ hip: [0, 0, 0.115], ankles: 0.4, width: 0.3, tuck: 15 })

/** As straight as an arm goes in a press. */
const REACH = (MANNEQUIN.upperArm + MANNEQUIN.forearm) * 0.999
/** From the wrist to the middle of the bar in the fist. */
const FIST = 0.045

type Press = {
  /** Where the bar or the dumbbells stop, from the neck: off the spine and toward the feet. */
  low: readonly [off: number, down: number]
  /** From the middle to each wrist, at the bottom and at the top. */
  wide: readonly [low: number, top: number]
  /** Where the elbows point: toward the feet, out and up. */
  elbows?: V3
}

/** Hands of a press by how far down it is: 0 is on straight arms over the shoulders. */
export function pressing(
  { hip, chest }: Pick<Pose, 'hip' | 'chest'>,
  { low, wide, elbows = [1, 1, -1] }: Press,
) {
  const { f, u } = frameOf(chest)
  const neck = add(hip, u, SPINE)
  const bottom = add(add(neck, f, low[0]), u, -low[1])
  const top = Math.sqrt(REACH ** 2 - (wide[1] - SHOULDER) ** 2)
  return (down: number): Pick<Pose, 'hands' | 'elbows'> => ({
    hands: lyingSides((side) => [
      neck[0] + (bottom[0] - neck[0]) * down,
      side * (wide[1] + (wide[0] - wide[1]) * down),
      neck[2] + top + (bottom[2] - FIST - neck[2] - top) * down,
    ]),
    elbows: lyingSides((side) => [elbows[0], side * elbows[1], elbows[2]]),
  })
}

/** On the right side, facing the viewer, head to the left, legs straight and together. The lower arm
 * is folded under the head and the other hand rests on the floor in front of the chest. */
export function onSide(): Pose {
  const both = sides((_, k): Foot => {
    const ankle: V3 = [LEG, 0, k === 'L' ? 0.16 : 0.055]
    return { at: ankle, toes: [0.3, -1, 0], instep: [-1, -0.3, 0], heel: 0, ankle }
  })
  return {
    hip: [0, 0, 0.18],
    pelvis: { pitch: 90, twist: 90 },
    chest: { pitch: 76, twist: 90 },
    ...feet(both),
    knees: [0, -1, 0],
    hands: { L: [-0.35, -0.355, 0.05], R: [-0.7, -0.02, 0.13] },
    elbows: { L: [0.21, -1, 0.31], R: [-0.7, -1, -0.12] },
  }
}

/** On a seat whose top is at `height`, with the feet flat under the knees. */
export function seated({ height = 0.45, lean = 0, width = 0.24, toesOut = 5 } = {}): Stand {
  const hip: V3 = [0, 0, height + 0.115]
  const both = stance({ width, toesOut, x: -0.38 })
  const low = { pitch: lean }
  const foot = { L: flat(both.L), R: flat(both.R) }
  return { hip, pelvis: low, chest: low, ...feet(foot), knees: kneesOver(hip, low, foot) }
}

/** Under a bar at `bar`, arms straight, or with the neck `pulled` this far up from there. */
export function hanging({ bar = 2.05, width = 0.46, pulled = 0 } = {}): Pose {
  const neck = bar - Math.sqrt(ARM ** 2 - (width / 2 - SHOULDER) ** 2) + pulled
  return { ...dangling(neck - SPINE), hands: sides((side) => [0, (side * width) / 2, bar]) }
}

/** On straight arms between two bars at `bars`, or with the neck `lowered` this far. */
export function supported({ bars = 1, width = 0.48, lowered = 0 } = {}): Pose {
  const neck = bars + Math.sqrt(ARM ** 2 - (width / 2 - SHOULDER) ** 2) - lowered
  return {
    ...dangling(neck - SPINE),
    hands: sides((side) => [0, (side * width) / 2, bars]),
    elbows: sides((side) => [1, side * 0.3, 0]),
  }
}
const dangling = (z: number): Stand => ({
  hip: [0, 0, z],
  pelvis: {},
  chest: {},
  ...feet(
    sides((side): Foot => {
      const ankle: V3 = [0.06, side * 0.08, z - 0.815]
      return { at: ankle, toes: [-1, 0, -0.7], instep: [-0.7, 0, 1], heel: 0, ankle }
    }),
  ),
  knees: [-1, 0, 0],
})

// ---------------------------------------------------------------- Hands
// Measured from the chest, so that they go along with it: for movements with `handsOnChest`. Their
// elbows are for an upright chest: `leaning` keeps them in place in front of a chest that leans.

export function leaning({ hands, elbows }: Hands, lean: number): Hands {
  const { f, u } = frameOf({ pitch: lean })
  const along = ([x, y, z]: V3): V3 => add(add([0, y, 0], f, -x), u, z)
  if (!elbows) return { hands }
  return {
    hands,
    elbows: Array.isArray(elbows) ? along(elbows) : { L: along(elbows.L), R: along(elbows.R) },
  }
}

/** Straight down from the shoulders, whatever the lean, `out` from the middle: 0.265 leaves room for
 * dumbbells. */
export const atSides = (lean = 0, out = 0.265): Hands => ({
  hands: sides((side) => [0.009 * lean, -side * out, -0.52]),
  elbows: sides((side) => [1, side * 0.4, 0]),
})

/** On the hips, elbows out. */
export const onHips: Hands = {
  hands: sides((side) => [0.01, side * -0.2, -0.34]),
  elbows: sides((side) => [0.7, side, 0]),
}

/** Together in front of the chest, wrists this far from the middle: less for a longer reach. Declare `touching` for the two hands. */
export const clasped = (forward = 0.3, up = -0.12, out = 0.075): Hands => ({
  hands: sides((side) => [forward, side * -out, up]),
  elbows: sides((side) => [0, side * 0.7, -1]),
})

/** Closed around a bar that lies `forward` and `up` from the neck. `elbows` is where they point. */
export const onBar = (
  forward: number,
  up: number,
  width: number,
  elbows: V3 = [0.2, 0.5, -1],
): Hands => ({
  hands: sides((side) => [forward, (-side * width) / 2, up]),
  elbows: sides((side) => [elbows[0], side * elbows[1], elbows[2]]),
})

/** Arms swung from the shoulders by an angle from the chest: 0 hangs down, 90 is straight ahead, 180
 * overhead and below 0 behind. `reach` is from shoulder to wrist: 0.53 is straight. */
export function swung(angle: number, { reach = 0.52, out = 0.2 } = {}): Hands {
  const [forward, down] = [Math.sin(angle * RAD), Math.cos(angle * RAD)]
  return {
    hands: sides((side) => [reach * forward, -side * out, -reach * down]),
    elbows: sides((side) => [down, side * 0.4, -forward]),
  }
}

/** Dumbbells at the shoulders, palms facing each other, elbows under them. */
export const atShoulders: Hands = onBar(0.185, -0.05, 0.47, [-0.25, 0.6, -1])

// ---------------------------------------------------------------- Head

/** Puts the head where the neck bends to, away from the line of the chest. */
export const withHead = (scene: CharacterScene, place: (body: Body) => V3): CharacterScene => ({
  ...scene,
  body: (t) => {
    const body = scene.body(t)
    return { ...body, head: place(body) }
  },
})
/** For a `bridge`: the head stays on the floor while the chest comes up. */
export const headDown = (scene: CharacterScene) =>
  withHead(scene, ({ neck }) => [neck[0] - 0.205, 0, 0.118])

// ---------------------------------------------------------------- Equipment

/** For `gear` of a movement: a dumbbell in each hand, called `dumbbellL` and `dumbbellR`. It points
 * along `axis`. */
export const dumbbells =
  (axis: V3 = [1, 0, 0]) =>
  ({ arms }: Pick<Body, 'arms'>): Gear[] =>
    (['L', 'R'] as const).flatMap((k) =>
      dumbbell(lerp(arms[k].end, arms[k].tip, 0.5), axis, axis[1] === 0).map((item) => ({
        ...item,
        name: `dumbbell${k}`,
      })),
    )

/** Shows the chest, both arms and the face of a figure on a level bench or on the floor. */
export const BENCH_CAMERA: Camera = { yaw: 48, pitch: 16 }
/** From lower down, or the bench would not look tilted. */
export const INCLINE_CAMERA: Camera = { yaw: 36, pitch: 13 }

type Rod = Extract<Gear, { kind: 'rod' }>
/** A straight piece painted just behind the forearm and hand of `arm`, or just in front of them with
 * `over`. By its own middle it would change places with them during the loop. */
export function besideArm(
  item: Rod,
  { mid, end }: Body['arms'][Side],
  camera: Camera,
  over = false,
): Rod {
  const { to } = projector(camera)
  const arm = (to(mid).depth + to(end).depth) / 2
  const own = (to(item.a).depth + to(item.b).depth) / 2
  return { ...item, back: arm - own + (over ? -0.01 : 0.01) }
}

/** The scene on another bench than the mannequin's, with its barbell or dumbbells in the fists: over
 * the body and behind the fingers. `grip` is from the middle to a hand on the bar. */
export function onBench(scene: CharacterScene, bench: Gear[], grip = 0.3): CharacterScene {
  const { camera } = scene
  const inFists = (item: Gear, arms: Body['arms']): Gear[] => {
    if (item.kind !== 'rod') return [item]
    if (item.name === 'dumbbellL') return [besideArm(item, arms.L, camera)]
    if (item.name === 'dumbbellR') return [besideArm(item, arms.R, camera)]
    if (item.name !== 'barbell' || item.b[1] - item.a[1] < 1) return [item]
    const at = (y: number): V3 => [item.a[0], y, item.a[2]]
    const inner = grip - 0.05
    const between = { ...item, a: at(-inner), b: at(inner) }
    const { back = 0 } = besideArm(between, arms.R, camera)
    return [
      besideArm({ ...item, b: at(-inner) }, arms.R, camera),
      // In front of the body, but never of the near arm.
      { ...between, back: Math.max(-0.12, back) },
      besideArm({ ...item, a: at(inner) }, arms.L, camera),
    ]
  }
  return {
    ...scene,
    body: (t) => {
      const body = scene.body(t)
      const held = body.gear?.filter(({ name }) => name !== 'bench') ?? []
      return { ...body, gear: [...bench, ...held.flatMap((item) => inFists(item, body.arms))] }
    },
  }
}

/** An authored movement with the equipment that the exercise's mannequin has, drawn and named as in a
 * conversion. For figures that face -x, or the viewer with `view: 'front'`. A barbell lies in the
 * hands, or at `bar`, forward and up from the neck along the chest. */
export function equipped(
  catalogId: string,
  movement: Movement,
  {
    hints = {},
    bar,
    view = 'side',
    ...rest
  }: Omit<CharacterScene, 'body' | 'source'> & {
    hints?: LiftHints
    bar?: readonly [forward: number, up: number]
    view?: View
  },
): CharacterScene {
  const animation = animationOf(catalogId)
  const barAt = ({ arms: { L, R }, neck, chest }: Body): V3 =>
    bar
      ? add(add(neck, chest.f, bar[0]), chest.u, bar[1])
      : lerp(lerp(L.end, L.tip, 0.5), lerp(R.end, R.tip, 0.5), 0.5)
  return {
    ...rest,
    body: (t) => {
      const body = perform(movement, t)
      const skeleton = skeletonAt(animation, t)
      const [x, , z] = barAt(body)
      if (skeleton.bar) skeleton.bar = [x, z]
      return { ...body, ...equip({ animation, t, hints, skeleton, body }, view) }
    },
  }
}

/** The scene with its barbell painted in front of the legs. The bar is long, and by its middle it
 * would be behind the near leg: the part between the hands, `grip` from the middle, goes by itself.
 * Not for a bar behind the body. */
export function barInFront(scene: CharacterScene, grip = 0.29): CharacterScene {
  const split = (item: Gear): Gear[] => {
    if (item.kind !== 'rod' || item.b[1] - item.a[1] < 1) return [item]
    const inner = (y: number): V3 => [item.a[0], y, item.a[2]]
    return [
      { ...item, b: inner(-grip) },
      { ...item, a: inner(-grip), b: inner(grip), back: -0.12 },
      { ...item, a: inner(grip) },
    ]
  }
  return {
    ...scene,
    body: (t) => {
      const body = scene.body(t)
      return { ...body, gear: body.gear?.flatMap(split) }
    },
  }
}
