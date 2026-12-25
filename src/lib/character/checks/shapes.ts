// The body and its equipment as solids the checks can measure, with the sizes that `draw` paints.
import {
  add,
  BALL,
  ballOfFoot,
  cross,
  dot,
  lerp,
  PAINT,
  sub,
  unit,
  type Body,
  type Gear,
  type Side,
  type V3,
} from '../body'
import type { Part, Point } from './types'

/** A limb: two balls and everything between them. */
export type Capsule = { a: V3; b: V3; ra: number; rb: number }
const capsule = (a: V3, ra: number, b: V3, rb: number): Capsule => ({ a, b, ra, rb })
const middle = (points: (V3 | undefined)[]): V3 => {
  const known = points.filter((p) => p !== undefined)
  return known.reduce<V3>((sum, p) => add(sum, p, 1 / known.length), [0, 0, 0])
}

/** The torso is wider than deep: three capsules side by side, from the seat up to the shoulders. */
function torso(body: Body, onlyChest: boolean): Capsule[] {
  const { hip, waist, neck, pelvis, chest } = body
  const ring = (
    at: V3,
    frame: typeof chest,
    [wide, deep]: readonly [number, number],
    edge: number,
  ) => [-1, 0, 1].map((k) => ({ p: add(at, frame.l, k * (wide - deep)), r: deep + edge / 2 }))
  const rings = [
    ring(hip, pelvis, PAINT.seat, PAINT.shortsEdge),
    ring(lerp(waist, hip, 0.5), pelvis, PAINT.belly, PAINT.shirtEdge),
    ring(lerp(waist, neck, 0.45), chest, PAINT.ribs, PAINT.shirtEdge),
    ring(add(neck, chest.u, -0.035), chest, PAINT.shoulders, PAINT.shirtEdge),
  ].slice(onlyChest ? 2 : 0)
  return rings.slice(1).flatMap((upper, i) =>
    upper.flatMap((top, k) => {
      const low = rings[i]?.[k]
      return low ? [capsule(low.p, low.r, top.p, top.r)] : []
    }),
  )
}

export type Parts = Record<Part, Capsule[]> & {
  /** Without the ends that belong to the neighbouring part. */
  chest: Capsule[]
  outer: Record<`${'upper' | 'thigh'}${Side}`, Capsule[]>
}

export function partsOf(body: Body): Parts {
  const limbs = (k: Side) => {
    const { root, mid, end, tip } = body.arms[k]
    const leg = body.legs[k]
    const cuff = lerp(root, mid, PAINT.cuff)
    const hem = lerp(leg.root, leg.mid, PAINT.hem)
    const calf = lerp(leg.mid, leg.end, PAINT.calfAt)
    const bare = capsule(
      hem,
      PAINT.thigh[0] + (PAINT.thigh[1] - PAINT.thigh[0]) * PAINT.hem,
      leg.mid,
      PAINT.thigh[1],
    )
    const s = leg.shoe
    const [heel, toe] = [middle([s[0], s[1], s[5], s[6]]), middle([s[2], s[3], s[7], s[8]])]
    const knuckle = lerp(ballOfFoot(s), middle([s[4], s[9]]), 0.35)
    return {
      upper: [
        capsule(root, PAINT.sleeve[0], cuff, PAINT.sleeve[1]),
        capsule(cuff, PAINT.upper[0], mid, PAINT.upper[1]),
      ],
      upperOuter: [capsule(cuff, PAINT.upper[0], mid, PAINT.upper[1])],
      fore: [capsule(mid, PAINT.fore[0], end, PAINT.fore[1])],
      hand: [capsule(end, PAINT.hand[0], lerp(end, tip, PAINT.handAt), PAINT.hand[1])],
      thigh: [capsule(leg.root, PAINT.short[0], hem, PAINT.short[1]), bare],
      thighOuter: [bare],
      shin: [
        capsule(leg.mid, PAINT.thigh[1], calf, PAINT.calf),
        capsule(calf, PAINT.calf, leg.end, PAINT.ankle),
      ],
      shoe: s[10]
        ? [capsule(heel, 0.045, knuckle, 0.04), capsule(knuckle, 0.04, toe, 0.035)]
        : [capsule(heel, 0.045, toe, 0.035)],
    }
  }
  const [l, r] = [limbs('L'), limbs('R')]
  return {
    torso: torso(body, false),
    chest: torso(body, true),
    head: [capsule(body.head, PAINT.head, body.head, PAINT.head)],
    upperL: l.upper,
    upperR: r.upper,
    foreL: l.fore,
    foreR: r.fore,
    handL: l.hand,
    handR: r.hand,
    thighL: l.thigh,
    thighR: r.thigh,
    shinL: l.shin,
    shinR: r.shin,
    shoeL: l.shoe,
    shoeR: r.shoe,
    outer: {
      upperL: l.upperOuter,
      upperR: r.upperOuter,
      thighL: l.thighOuter,
      thighR: r.thighOuter,
    },
  }
}

const clamp01 = (value: number) => Math.max(0, Math.min(1, value))
const distance = (a: V3, b: V3) => Math.hypot(...sub(a, b))

/** How deep two capsules go into each other, below 0 when they are apart. */
export function overlap(p: Capsule, q: Capsule): number {
  const [d1, d2, r] = [sub(p.b, p.a), sub(q.b, q.a), sub(p.a, q.a)]
  const [a, e, b, c, f] = [dot(d1, d1), dot(d2, d2), dot(d1, d2), dot(d1, r), dot(d2, r)]
  // Closest points of two segments (Ericson, Real-Time Collision Detection, 5.1.9).
  let s = 0
  let t = 0
  if (a > 1e-9 && e > 1e-9) {
    const denominator = a * e - b * b
    s = denominator > 1e-9 ? clamp01((b * f - c * e) / denominator) : 0
    t = clamp01((b * s + f) / e)
    s = clamp01((b * t - c) / a)
  } else if (a > 1e-9) s = clamp01(-c / a)
  else if (e > 1e-9) t = clamp01(f / e)
  const apart = distance(lerp(p.a, p.b, s), lerp(q.a, q.b, t))
  return p.ra + (p.rb - p.ra) * s + q.ra + (q.rb - q.ra) * t - apart
}

const toSegment = (p: V3, a: V3, b: V3) => {
  const along = sub(b, a)
  return distance(p, lerp(a, b, clamp01(dot(sub(p, a), along) / (dot(along, along) || 1))))
}
/** From a point to a block, given how far it is from the middle along each edge. */
const toBlock = (offsets: number[], halves: number[]) => {
  const out = offsets.map((offset, i) => Math.abs(offset) - (halves[i] ?? 0))
  return Math.hypot(...out.map((v) => Math.max(0, v))) + Math.min(0, Math.max(...out))
}

/** From a point to the surface of a piece of equipment, below 0 inside it. */
export function toGear(p: V3, item: Gear): number {
  switch (item.kind) {
    case 'rod':
      return toSegment(p, item.a, item.b) - item.r
    case 'band':
      return (
        Math.min(...item.points.slice(1).map((b, i) => toSegment(p, item.points[i] as V3, b))) -
        item.r
      )
    case 'disc': {
      const from = sub(p, item.at)
      const high = dot(from, unit(item.axis))
      const wide = Math.sqrt(Math.max(0, dot(from, from) - high * high))
      return toBlock([wide, high], [item.r, item.thick / 2])
    }
    case 'box': {
      const from = sub(p, lerp(item.min, item.max, 0.5))
      return toBlock(
        from,
        sub(item.max, item.min).map((v) => v / 2),
      )
    }
    case 'slab': {
      const from = sub(p, lerp(item.a, item.b, 0.5))
      const [along, side] = [unit(sub(item.b, item.a)), unit(item.across)]
      return toBlock(
        [dot(from, along), dot(from, side), dot(from, unit(cross(along, side)))],
        [distance(item.a, item.b) / 2, item.wide / 2, item.thick / 2],
      )
    }
  }
}

/** How deep a capsule goes into equipment, below 0 when they are apart. */
export function sinks({ a, b, ra, rb }: Capsule, item: Gear): number {
  const steps = Math.ceil(distance(a, b) / 0.02)
  let deepest = -Infinity
  for (let i = 0; i <= steps; i += 1) {
    const u = steps ? i / steps : 0
    deepest = Math.max(deepest, ra + (rb - ra) * u - toGear(lerp(a, b, u), item))
  }
  return deepest
}

/** Lowest height of a capsule. */
export const bottom = ({ a, b, ra, rb }: Capsule) => Math.min(a[2] - ra, b[2] - rb)

/** Lowest height of equipment. A rod counts as cut off square at its ends, like a real post. */
export function gearBottom(item: Gear): number {
  switch (item.kind) {
    case 'rod': {
      const upright = unit(sub(item.b, item.a))[2]
      return Math.min(item.a[2], item.b[2]) - item.r * Math.sqrt(1 - upright * upright)
    }
    case 'band':
      return Math.min(...item.points.map((p) => p[2])) - item.r
    case 'disc': {
      const high = Math.abs(unit(item.axis)[2])
      return item.at[2] - item.r * Math.sqrt(1 - high * high) - (item.thick / 2) * high
    }
    case 'box':
      return item.min[2]
    case 'slab': {
      const side = unit(item.across)
      const normal = unit(cross(sub(item.b, item.a), side))
      const reach = (item.wide / 2) * Math.abs(side[2]) + (item.thick / 2) * Math.abs(normal[2])
      return Math.min(item.a[2], item.b[2]) - reach
    }
  }
}

/** All equipment by name, with the ball and the bell of the body as balls. */
export function gearOf(body: Body): Map<string, Gear[]> {
  const all = new Map<string, Gear[]>()
  for (const item of body.gear ?? []) {
    const name = item.name ?? 'gear'
    all.set(name, [...(all.get(name) ?? []), item])
  }
  const round = (at: V3, r: number): Gear[] => [{ kind: 'rod', a: at, b: at, r }]
  if (body.ball) all.set('ball', round(body.ball, BALL))
  if (body.bell) all.set('bell', round(body.bell, PAINT.bell))
  return all
}

/** Where a named point is, and the solids it touches the floor or equipment with. */
export function contactOf(body: Body, parts: Parts, point: Point): { at: V3; solids: Capsule[] } {
  if (point === 'hip') return { at: body.hip, solids: parts.torso.slice(0, 3) }
  if (point === 'back') return { at: body.waist, solids: parts.torso }
  if (point === 'head') return { at: body.head, solids: parts.head }
  const side = point.slice(-1) as Side
  const { arms, legs } = body
  switch (point.slice(0, -1)) {
    case 'hand':
      return { at: arms[side].end, solids: parts[`hand${side}`] }
    case 'elbow': {
      const at = arms[side].mid
      return { at, solids: [capsule(at, PAINT.upper[1], at, PAINT.upper[1])] }
    }
    case 'knee': {
      const at = legs[side].mid
      return { at, solids: [capsule(at, PAINT.thigh[1], at, PAINT.thigh[1])] }
    }
    default: {
      const { shoe } = legs[side]
      const r = PAINT.shoeEdge / 2
      const heel = middle([shoe[1], shoe[6]])
      const toe = middle([shoe[2], shoe[7]])
      if (point.startsWith('heel')) return { at: heel, solids: [capsule(heel, r, heel, r)] }
      if (point.startsWith('ball')) {
        const at = ballOfFoot(shoe)
        return { at, solids: [capsule(at, r, at, r)] }
      }
      if (point.startsWith('ankle')) {
        return { at: legs[side].end, solids: shoe.map((p) => capsule(p, r, p, r)) }
      }
      if (point.startsWith('toe')) return { at: toe, solids: [capsule(toe, r, toe, r)] }
      return { at: lerp(heel, toe, 0.5), solids: [capsule(heel, r, toe, r)] }
    }
  }
}
