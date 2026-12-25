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
  type Gear,
  type Side,
  type V3,
} from './body'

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

/** What a side view cannot tell. */
export type LiftHints = {
  /** Dumbbells held palms in, this far out from the middle, clear of the thighs. */
  bellsBeside?: number
  /** A bench standing across the figure: its near and far edge and its height. */
  benchAcross?: { from: number; to: number; top: number }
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

/** The app's foot outline, but a pointed foot keeps its thickness when its sole never changes side. */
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
    ankle,
    at(footTip, 0, 0.041),
    at(footTip, 0, 0.075),
    at(ankle, -0.04, 0.075),
    at(ankle, -0.03, 0),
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
    const end = at(side.wrist, hints.bellsBeside ? y * hints.bellsBeside : wide * 1.12)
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
      tip: at(side.handTip, hints.bellsBeside ? end[1] : wide * 1.06),
    }
  }
  const leg = (k: Side) => {
    const y = k === 'L' ? -1 : 1
    const side = s.sides[k]
    return {
      root: at(s.hip, y * HIP),
      mid: at(side.knee, y * (HIP + 0.03)),
      end: at(side.ankle, y * (HIP + 0.02)),
      shoe: outline(side, soleSides(animation)[k]).flatMap((p) =>
        [-0.036, 0.036].map((w) => at(p, y * (HIP + 0.02) + w)),
      ),
    }
  }
  const arms = { L: arm('L'), R: arm('R') }
  const gear: Gear[] = []
  const across: V3 = [0, 1, 0]
  if (s.bar) gear.push(...barbell(at(s.bar)))
  if (hints.bellsBeside) {
    for (const arm of [arms.L, arms.R])
      gear.push(...dumbbell(lerp(arm.end, arm.tip, 0.35), [1, 0, 0]))
  } else if (animation.load === 'dumbbell-end')
    gear.push(...dumbbell(arms.L.end), ...dumbbell(arms.R.end))
  for (const prop of animation.props ?? []) {
    if (prop.kind === 'pullupBar') {
      const grip = at(skeletonAt(animation, 0).sides[prop.grip ?? 'R'].wrist)
      gear.push({ kind: 'rod', a: add(grip, across, -0.6), b: add(grip, across, 0.6), r: 0.018 })
    } else if (prop.kind === 'cable') {
      const top = at(prop.at)
      gear.push({ kind: 'rod', a: at([prop.at[0], 0]), b: top, r: 0.03 })
      gear.push({ kind: 'rod', a: top, b: lerp(arms.L.end, arms.R.end, 0.5), r: 0.006 })
    } else if (prop.kind === 'bench') {
      const [x, z] = prop.at
      const beside = hints.benchAcross
      // Along the figure as in the app (its tilt is not drawn yet), or across it.
      const [x0, x1, top, half] = beside
        ? [beside.from, beside.to, beside.top, 0.45]
        : [x - (prop.length ?? 0.62), x + 0.3, z, 0.14]
      const legs: [number, number][] = beside
        ? [-0.36, 0.36].map((y) => [(x0 + x1) / 2, y])
        : [
            [x0 + 0.12, 0],
            [x1 - 0.12, 0],
          ]
      for (const [px, y] of legs) {
        gear.push({ kind: 'rod', a: [px, y, 0], b: [px, y, top - 0.07], r: 0.022 })
      }
      gear.push({ kind: 'box', min: [x0, -half, top - 0.07], max: [x1, half, top] })
    }
  }
  const loaded = arms[animation.loadSide ?? 'R']
  return {
    hip: at(s.hip),
    waist: at(s.spine),
    neck: at(s.shoulder),
    head: add(at(s.shoulder), unit(sub(at(s.head), at(s.shoulder))), 0.21),
    pelvis: frame(s.hip, s.spine),
    chest,
    face: chest,
    arms,
    legs: { L: leg('L'), R: leg('R') },
    gear,
    ...(animation.load === 'kettlebell'
      ? { bell: add(loaded.end, unit(sub(loaded.end, loaded.mid)), 0.1) }
      : {}),
  }
}

function barbell(at: V3): Gear[] {
  const y = (k: number): V3 => [at[0], k, at[2]]
  const plate = (k: number): Gear => ({
    kind: 'disc',
    at: y(k),
    axis: [0, 1, 0],
    r: 0.21,
    thick: 0.05,
  })
  return [
    { kind: 'rod', a: y(-0.72), b: y(-0.6), r: 0.02 },
    plate(-0.6),
    { kind: 'rod', a: y(-0.6), b: y(0.6), r: 0.014 },
    plate(0.6),
    { kind: 'rod', a: y(0.6), b: y(0.72), r: 0.02 },
  ]
}

function dumbbell(at: V3, axis: V3 = [0, 1, 0]): Gear[] {
  const y = (k: number): V3 => add(at, axis, k)
  return [
    { kind: 'rod', a: y(-0.1), b: y(0.1), r: 0.014 },
    { kind: 'disc', at: y(-0.1), axis, r: 0.065, thick: 0.06 },
    { kind: 'disc', at: y(0.1), axis, r: 0.065, thick: 0.06 },
  ]
}

/** Automatic, front views: the figure faces the viewer and its picture plane is x and z. */
export function liftFront(animation: ExerciseAnimation, t: number): Body {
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
  const arms = { L: arm('L'), R: arm('R') }
  const loaded = arms[animation.loadSide ?? 'R']
  return {
    hip: at(s.hip),
    waist: lerp(at(s.hip), at(s.shoulder), 0.5),
    neck: at(s.shoulder),
    head: add(at(s.shoulder), u, 0.21),
    pelvis: upright,
    chest,
    face: chest,
    arms,
    legs: { L: leg('L'), R: leg('R') },
    ...(animation.load === 'kettlebell'
      ? { bell: add(loaded.end, unit(sub(loaded.end, loaded.mid)), 0.1) }
      : {}),
  }
}
