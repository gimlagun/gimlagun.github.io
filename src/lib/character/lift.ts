// Converts the flat exercise animations: the pose gets width and depth, nothing else is authored.
import {
  frontSkeletonAt,
  MANNEQUIN,
  poseAt,
  skeletonAt,
  type ExerciseAnimation,
  type SideSkeleton,
} from '@/lib/exerciseAnimation'
import {
  add,
  armInRibs,
  bend,
  bendToes,
  clearOfRibs,
  cross,
  dot,
  HIP,
  lerp,
  RAD,
  shoeOf,
  SHOULDER,
  SOLE,
  spin,
  sub,
  TOES,
  unit,
  type Body,
  type Frame,
  type Side,
  type V3,
} from './body'
import { equip } from './equipment'
import type { LiftHints } from './equipment/types'

/** What a side view cannot tell about the body itself. */
export type BodyHints = StanceHints & {
  /** Which way the figure looks when it stands: -1 is to the left, along -x, and 1 to the right. It
   * follows from the knees and toes, but straight legs may tell it wrong. */
  faces?: Facing
}
export type Facing = 1 | -1

/** Where the legs of a side view stand, which a flat picture cannot tell. For feet on the floor. */
type StanceHints = {
  /** How far each foot is from the middle, in metres. About as wide as the hips when left out. */
  feetOut?: number
  /** How far each knee opens from the middle when it is bent. Over the feet when left out. */
  kneesOut?: number
  /** Degrees that the toes turn out. */
  toesOut?: number
  /** Height of the step under the balls of the feet, for heels that move over its edge. */
  toesAt?: number
}

/** From the ankle to the tip of the foot. */
const FOOT = 0.16
/** From the ankle down to the sole. */
const SOLE_DEPTH = 0.075

/** Frames on each side that an elbow looks at to choose its direction. */
const SWING = 7

/** The farthest that a hand moves out to keep a straight arm out of the ribs. */
const HAND_ASIDE = 0.035

const planar = (p: readonly [number, number]): V3 => [p[0], 0, p[1]]

/** How far the elbow sits off the line from shoulder to wrist, for every frame of the loop. */
type Offsets = Record<Side, V3[]>
const offsetCache = new WeakMap<ExerciseAnimation, Offsets>()

function elbowOffsets(animation: ExerciseAnimation): Offsets {
  const known = offsetCache.get(animation)
  if (known) return known
  const count = animation.frames
  const offsets: Offsets = { L: [], R: [] }
  for (let i = 0; i < count; i += 1) {
    const s = skeletonAt(animation, i / count)
    for (const k of ['L', 'R'] as const) {
      const root = planar(s.shoulders[k])
      const along = unit(sub(planar(s.sides[k].wrist), root))
      const arm = sub(planar(s.sides[k].elbow), root)
      offsets[k].push(add(arm, along, -dot(arm, along)))
    }
  }
  offsetCache.set(animation, offsets)
  return offsets
}

type Flat = readonly [number, number]
/** Sine of the angle from shin to foot. Its sign says on which side the sole is. */
const footTurn = ({ knee, ankle, footTip }: SideSkeleton) => {
  const [ax, az] = [footTip[0] - ankle[0], footTip[1] - ankle[1]]
  const [kx, kz] = [knee[0] - ankle[0], knee[1] - ankle[1]]
  return (kx * az - kz * ax) / ((Math.hypot(ax, az) || 1) * (Math.hypot(kx, kz) || 1))
}

const soleCache = new WeakMap<ExerciseAnimation, Record<Side, number>>()
/** The side of the sole when it stays the same all loop long, otherwise 0. */
function soleSides(animation: ExerciseAnimation): Record<Side, number> {
  const known = soleCache.get(animation)
  if (known) return known
  const count = animation.frames
  const poses = Array.from({ length: count }, (_, i) => skeletonAt(animation, i / count).sides)
  const side = (k: Side) => {
    const turns = poses.map((sides) => footTurn(sides[k]))
    const [low, high] = [Math.min(...turns), Math.max(...turns)]
    return low > -0.02 && high > 0.1 ? 1 : high < 0.02 && low < -0.1 ? -1 : 0
  }
  const sides = { L: side('L'), R: side('R') }
  soleCache.set(animation, sides)
  return sides
}

const facingCache = new WeakMap<ExerciseAnimation, Facing>()
/** Which way the figure of a side view faces, for the whole loop: knees bend forward. */
export function facingOf(animation: ExerciseAnimation): Facing {
  const known = facingCache.get(animation)
  if (known) return known
  let bent = 0
  for (let i = 0; i < animation.frames; i += 1) {
    const { hip, sides } = skeletonAt(animation, i / animation.frames)
    for (const { knee, ankle } of [sides.L, sides.R]) {
      const [x, z] = [ankle[0] - hip[0], ankle[1] - hip[1]]
      const off = (knee[0] - hip[0]) * z - (knee[1] - hip[1]) * x
      bent += off / (Math.hypot(x, z) || 1) / animation.frames
    }
  }
  // A figure that turns round bends its knees both ways: it starts like the others.
  const faces = bent < -0.01 ? 1 : -1
  facingCache.set(animation, faces)
  return faces
}

/** On paper L is the side nearest to the viewer. Of a figure that faces +x that is its right side, so
 * the sides change names, also at the end of the names of its equipment. */
function turnedRound(body: Body): Body {
  const other = ({ f, l, u }: Frame): Frame => ({ f, l: add([0, 0, 0], l, -1), u })
  const swapped = (name: string) => name.replace(/[LR]$/, (side) => (side === 'L' ? 'R' : 'L'))
  return {
    ...body,
    pelvis: other(body.pelvis),
    chest: other(body.chest),
    face: other(body.face),
    arms: { L: body.arms.R, R: body.arms.L },
    legs: { L: body.legs.R, R: body.legs.L },
    gear: body.gear?.map((item) => ({ ...item, name: item.name && swapped(item.name) })),
  }
}

/** The app's foot outline in the order of `shoeOf`, but a pointed foot keeps its thickness when its sole never changes side. */
function outline(foot: SideSkeleton, sole: number): Flat[] {
  const { ankle, footTip } = foot
  const length = Math.hypot(footTip[0] - ankle[0], footTip[1] - ankle[1]) || 1
  const along: Flat = [(footTip[0] - ankle[0]) / length, (footTip[1] - ankle[1]) / length]
  const turned = Math.max(-1, Math.min(1, footTurn(foot) / 0.5))
  const deep = sole ? sole * Math.max(0.7, Math.abs(turned)) : turned
  const at = (from: Flat, forward: number, depth: number): Flat => [
    from[0] + along[0] * forward - along[1] * deep * depth,
    from[1] + along[1] * forward + along[0] * deep * depth,
  ]
  return [
    at(ankle, -0.03, 0),
    at(ankle, -0.04, SOLE_DEPTH),
    at(footTip, 0, SOLE_DEPTH),
    at(footTip, 0, 0.041),
    ankle,
  ]
}

/** How the sole of a foot lies: the side of its front, and how far it points down. */
function footPitch({ ankle, footTip }: SideSkeleton, deep: number) {
  const front = -Math.sign(deep)
  return { front, down: Math.atan2(ankle[1] - footTip[1], front * (footTip[0] - ankle[0])) }
}
/** How far below the ankle the sole is, `from` it, when the foot points down by `angle`. */
const soleDrop = (angle: number, from: number) =>
  from * Math.sin(angle) + SOLE_DEPTH * Math.cos(angle)

const toeCache = new WeakMap<ExerciseAnimation, Map<number, Record<Side, boolean>>>()
/** The feet that stand on their toes all loop long, such as in a plank. `step` is the height of what
 * is under them. Feet that come and go stay as they are: quick ones would jerk. */
function toeStands(animation: ExerciseAnimation, step: number): Record<Side, boolean> {
  const known = toeCache.get(animation) ?? new Map<number, Record<Side, boolean>>()
  toeCache.set(animation, known)
  const found = known.get(step)
  if (found) return found
  const count = animation.frames
  const poses = Array.from({ length: count }, (_, i) => skeletonAt(animation, i / count).sides)
  const side = (k: Side) =>
    poses.every((sides) => {
      const deep = soleSides(animation)[k] || footTurn(sides[k])
      const { down } = footPitch(sides[k], deep)
      const tip = sides[k].ankle[1] - soleDrop(down, FOOT) - step
      return Math.cos(down) > -0.2 && Math.abs(tip) < 0.05
    })
  const stands = { L: side('L'), R: side('R') }
  known.set(step, stands)
  return stands
}

/** On paper a foot with its heel up stands on the tip of its toes. Here it comes down to the ball: the
 * heel turns up as far as that helps, and the ankle sinks for the rest. */
function ontoBall(foot: SideSkeleton, deep: number, ground: number) {
  const [ax, az] = foot.ankle
  const { front, down } = footPitch(foot, deep)
  const long = FOOT - TOES
  const drop = soleDrop(down, long)
  const gap = az - drop - ground - SOLE
  if (down <= 0 || gap <= 0) return { foot, sunk: 0 }
  const lowest = Math.atan2(long, SOLE_DEPTH)
  const wanted = (drop + gap) / Math.hypot(long, SOLE_DEPTH)
  const turned = Math.asin(Math.min(1, wanted)) - (Math.PI / 2 - lowest)
  const angle = Math.max(down, Math.min(lowest, turned))
  // An upright shin would have to stretch, so it gives less than a lying one.
  const upright = Math.min(1, Math.abs(foot.knee[1] - az) / MANNEQUIN.shin)
  const most = 0.05 - 0.03 * upright
  const sunk = Math.max(0, Math.min(most, gap - (soleDrop(angle, long) - drop)))
  const ankle: SideSkeleton['ankle'] = [ax, az - sunk]
  const footTip: SideSkeleton['footTip'] = [
    ax + front * FOOT * Math.cos(angle),
    ankle[1] - FOOT * Math.sin(angle),
  ]
  return { foot: { ...foot, ankle, footTip }, sunk }
}

/** The body of a side-view animation at loop time `t`. */
export function lift(
  animation: ExerciseAnimation,
  t: number,
  hints: LiftHints & BodyHints = {},
): Body {
  const s = skeletonAt(animation, t)
  const faces = hints.faces ?? facingOf(animation)
  const at = (p: readonly [number, number], y = 0): V3 => [p[0], y, p[1]]
  const frame = (from: readonly [number, number], to: readonly [number, number]): Frame => {
    const u = unit([to[0] - from[0], 0, to[1] - from[1]])
    // `l` points to the side called L on paper until `turnedRound` puts it right.
    return { f: [faces * u[2], 0, -faces * u[0]], l: [0, -1, 0], u }
  }
  const flat = frame(s.spine, s.shoulder)
  const [f, l] = spin(flat.f, flat.l, -faces * poseAt(animation, t).twist * RAD)
  const chest: Frame = { f, l, u: flat.u }
  const arm = (k: Side) => {
    const y = k === 'L' ? -1 : 1
    const side = s.sides[k]
    // A turned chest brings the shoulders, and the arms with them, toward the middle.
    const wide = y * SHOULDER * Math.abs(chest.l[1])
    const root = at(s.shoulders[k], wide)
    const out = hints.handsOut ?? hints.bellsBeside
    const end = at(side.wrist, out ? y * out : wide * 1.12)
    // On paper an elbow changes sides by jumping through the arm. Here it follows its average
    // direction over the frames around it, and the less those agree, the more it swings outward.
    const offsets = elbowOffsets(animation)[k]
    const frame = t * offsets.length
    let mean: V3 = [0, 0, 0]
    let total = 1e-6
    for (let i = -SWING; i <= SWING; i += 1) {
      const place = (((frame + i) % offsets.length) + offsets.length) % offsets.length
      const low = Math.floor(place)
      const from = offsets[low % offsets.length] as V3
      const out = lerp(from, offsets[(low + 1) % offsets.length] as V3, place - low)
      const weight = 1 - Math.abs(i) / (SWING + 1)
      mean = add(mean, out, weight)
      total += weight * Math.hypot(...out)
    }
    const agree = Math.min(1, Math.hypot(...mean) / total)
    const swung = add(
      add([0, 0, 0], mean, 1 / total),
      [0, Math.sign(y), 0],
      0.08 + 1.2 * (1 - agree),
    )
    // The elbow of a lowered arm never points forward: what does so on paper turns outward.
    const line = unit(sub(end, root))
    const down = -dot(line, chest.u)
    const ahead = add([0, 0, 0], cross(line, chest.l), -faces)
    const wrong = Math.max(0, dot(swung, ahead)) * Math.max(0, Math.min(1, 3 * down + 0.5))
    const pole = add(add(swung, ahead, -wrong), [0, Math.sign(y), 0], wrong)
    const reach = (end: V3) => {
      const { mid } = bend(root, end, MANNEQUIN.upperArm, MANNEQUIN.forearm, pole)
      return clearOfRibs({ root, mid, end }, at(s.shoulder), chest, k)
    }
    let limb = reach(end)
    // A straight arm along the body has no elbow to turn: the hand moves out a little instead.
    const left = out ? 0 : armInRibs(root, limb.mid, at(s.shoulder), chest)
    const aside = y * Math.min(HAND_ASIDE, 4 * left)
    if (aside) limb = reach(add(end, [0, aside, 0]))
    return { ...limb, tip: at(side.handTip, out ? end[1] : wide * 1.06 + aside) }
  }
  const leg = (k: Side) => {
    const y = k === 'L' ? -1 : 1
    const { feetOut, kneesOut = feetOut, toesOut = 0, toesAt = 0 } = hints
    const flat = s.sides[k]
    const ground = flat.ankle[1] > toesAt ? toesAt : 0
    const sole = soleSides(animation)[k]
    const { foot, sunk } = toeStands(animation, toesAt)[k]
      ? ontoBall(flat, sole || footTurn(flat), ground)
      : { foot: flat, sunk: 0 }
    const root = at(s.hip, y * HIP)
    const out = y * (feetOut ?? HIP + 0.02)
    const end = at(foot.ankle, out)
    const knee = at(flat.knee, y * (HIP + 0.03))
    let mid = knee
    if (sunk) {
      // The leg follows the ankle down and keeps its bones and the way its knee points.
      const old = at(flat.ankle, out)
      const [thigh, shin] = [Math.hypot(...sub(knee, root)), Math.hypot(...sub(old, knee))]
      const give = Math.max(1, Math.hypot(...sub(end, root)) / ((thigh + shin) * 0.9995))
      const line = unit(sub(old, root))
      const off = sub(knee, root)
      mid = bend(root, end, thigh * give, shin * give, add(off, line, -dot(off, line))).mid
    }
    if (kneesOut !== undefined) {
      // A foot farther out needs a longer leg than the flat picture has: both bones give a little.
      const { thigh, shin } = MANNEQUIN
      const give = Math.max(1, Math.hypot(...sub(end, root)) / ((thigh + shin) * 0.998))
      const pole = sub(at(flat.knee, y * kneesOut), root)
      mid = bend(root, end, thigh * give, shin * give, pole).mid
    }
    const turn = faces * y * toesOut * RAD
    const shoe = [-0.036, 0.036].flatMap((w) =>
      outline(foot, sole).map(([px, z]): V3 => {
        const x = px - end[0]
        return [
          end[0] + x * Math.cos(turn) - w * Math.sin(turn),
          end[1] + x * Math.sin(turn) + w * Math.cos(turn),
          z,
        ]
      }),
    )
    return { root, mid, end, shoe: bendToes(shoe, ground) }
  }
  const body: Body = {
    hip: at(s.hip),
    waist: at(s.spine),
    neck: at(s.shoulder),
    head: add(at(s.shoulder), unit(sub(at(s.head), at(s.shoulder))), 0.21),
    pelvis: frame(s.hip, s.spine),
    chest,
    face: chest,
    arms: { L: arm('L'), R: arm('R') },
    legs: { L: leg('L'), R: leg('R') },
  }
  const whole = { ...body, ...equip({ animation, t, hints, skeleton: s, body }, 'side') }
  return faces > 0 ? turnedRound(whole) : whole
}

/** Automatic, front views: the figure faces the viewer and its picture plane is x and z. */
export function liftFront(animation: ExerciseAnimation, t: number, hints: LiftHints = {}): Body {
  const s = frontSkeletonAt(animation, t)
  const at = (p: readonly [number, number], y = 0): V3 => [p[0], y, p[1]]
  const u = unit(sub(at(s.shoulder), at(s.hip)))
  const f: V3 = [0, -1, 0]
  const upright: Frame = { f, l: [1, 0, 0], u: [0, 0, 1] }
  const chest: Frame = { f, l: cross(u, f), u }
  const limbs = (k: Side) => s.sides[k]
  const arm = (k: Side) => ({
    root: add(at(s.shoulder), chest.l, SHOULDER * (k === 'L' ? 1 : -1)),
    mid: at(limbs(k).elbow, -0.03),
    end: at(limbs(k).wrist, -0.05),
    tip: at(limbs(k).handTip, -0.05),
  })
  const leg = (k: Side) => {
    const sign = k === 'L' ? 1 : -1
    const ankle = at(limbs(k).ankle)
    return {
      root: at([s.hip[0] + HIP * sign, s.hip[1]]),
      mid: at(limbs(k).knee, -0.04),
      end: ankle,
      shoe: shoeOf(ankle, [0.45 * sign, -1, 0]),
    }
  }
  const body: Body = {
    hip: at(s.hip),
    waist: lerp(at(s.hip), at(s.shoulder), 0.5),
    neck: at(s.shoulder),
    head: add(at(s.shoulder), u, 0.21),
    pelvis: upright,
    chest,
    face: chest,
    arms: { L: arm('L'), R: arm('R') },
    legs: { L: leg('L'), R: leg('R') },
  }
  const skeleton = skeletonAt(animation, t)
  return { ...body, ...equip({ animation, t, hints, skeleton, body }, 'front') }
}
