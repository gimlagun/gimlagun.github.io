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
  bend,
  cross,
  dot,
  HIP,
  lerp,
  RAD,
  shoeOf,
  SHOULDER,
  spin,
  sub,
  unit,
  type Body,
  type Frame,
  type Side,
  type V3,
} from './body'
import { equip } from './equipment'
import type { LiftHints } from './equipment/types'

/** Frames on each side that an elbow looks at to choose its direction. */
const SWING = 7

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
    at(ankle, -0.04, 0.075),
    at(footTip, 0, 0.075),
    at(footTip, 0, 0.041),
    ankle,
  ]
}

/** The body of a side-view animation at loop time `t`. */
export function lift(animation: ExerciseAnimation, t: number, hints: LiftHints = {}): Body {
  const s = skeletonAt(animation, t)
  const at = (p: readonly [number, number], y = 0): V3 => [p[0], y, p[1]]
  const frame = (from: readonly [number, number], to: readonly [number, number]): Frame => {
    const u = unit([to[0] - from[0], 0, to[1] - from[1]])
    const f: V3 = [-u[2], 0, u[0]]
    return { f, l: cross(u, f), u }
  }
  const flat = frame(s.spine, s.shoulder)
  const [f, l] = spin(flat.f, flat.l, poseAt(animation, t).twist * RAD)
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
    const pole = add(
      add([0, 0, 0], mean, 1 / total),
      [0, Math.sign(y), 0],
      0.08 + 1.2 * (1 - agree),
    )
    return {
      root,
      mid: bend(root, end, MANNEQUIN.upperArm, MANNEQUIN.forearm, pole).mid,
      end,
      tip: at(side.handTip, out ? end[1] : wide * 1.06),
    }
  }
  const leg = (k: Side) => {
    const y = k === 'L' ? -1 : 1
    const side = s.sides[k]
    return {
      root: at(s.hip, y * HIP),
      mid: at(side.knee, y * (HIP + 0.03)),
      end: at(side.ankle, y * (HIP + 0.02)),
      shoe: [-0.036, 0.036].flatMap((w) =>
        outline(side, soleSides(animation)[k]).map((p) => at(p, y * (HIP + 0.02) + w)),
      ),
    }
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
  return { ...body, ...equip({ animation, t, hints, skeleton: s, body }, 'side') }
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
