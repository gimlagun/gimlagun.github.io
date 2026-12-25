// Bands, cables, bars and ropes.
import { frontSkeletonAt, skeletonAt, type ExerciseAnimation } from '@/lib/exerciseAnimation'
import { add, lerp, sub, unit, type Body, type Gear, type Side, type V3 } from '../body'
import type { Area, Equipment, Figure } from './types'

/** No hints yet: what this area needs from an exercise goes here. */
export type LineHints = object

const flat = (p: readonly [number, number], y = 0): V3 => [p[0], y, p[1]]
const SIDES: Side[] = ['L', 'R']
/** -1 is the side nearest to the viewer of a side view. */
const sign = (k: Side) => (k === 'L' ? -1 : 1)

const BAND = 0.011
const CABLE = 0.006
const BAR = 0.018

/** Where a closed hand holds something. */
const GRIP = 0.35
const palm = ({ arms }: Body, k: Side): V3 => lerp(arms[k].end, arms[k].tip, GRIP)
const between = (body: Body): V3 => lerp(palm(body, 'L'), palm(body, 'R'), 0.5)

/** Where a hand of the first frame holds something that does not move. */
function firstGrip(animation: ExerciseAnimation, k: Side): V3 {
  const { wrist, handTip } = skeletonAt(animation, 0).sides[k]
  return lerp(flat(wrist), flat(handTip), GRIP)
}

const rod = (a: V3, b: V3, r: number): Gear => ({ kind: 'rod', a, b, r })

/** A band, cable or rope through these points, in short pieces so that each one passes in front of
 * or behind the body by itself. */
function strand(points: V3[], r = BAND, longest = 0.35): Gear[] {
  return points.slice(1).flatMap((b, i) => {
    const a = points[i] as V3
    const count = Math.max(1, Math.ceil(Math.hypot(...sub(b, a)) / longest))
    return Array.from({ length: count }, (_, k): Gear => ({
      kind: 'band',
      points: [lerp(a, b, k / count), lerp(a, b, (k + 1) / count)],
      r,
    }))
  })
}

/** A short handle through a closed hand. */
const handle = (at: V3, axis: V3 = [0, 1, 0], half = 0.065): Gear =>
  rod(add(at, axis, -half), add(at, axis, half), BAR)

/** Middle of the sole. */
function sole({ legs }: Body, k: Side): V3 {
  const { shoe } = legs[k]
  return [1, 2, 6, 7].reduce<V3>((sum, i) => add(sum, shoe[i] as V3, 0.25), [0, 0, 0])
}

/** Which way a foot is wide. */
const acrossFoot = ({ legs }: Body, k: Side): V3 =>
  unit(sub(legs[k].shoe[5] as V3, legs[k].shoe[0] as V3))

/** Just under the sole, `out` of the middle of the foot, toward that side of the figure. */
function underSole(body: Body, k: Side, out: number): V3 {
  const across = acrossFoot(body, k)
  const toward = sub(body.legs[k].root, body.hip)
  const side = Math.sign(across[0] * toward[0] + across[1] * toward[1]) || 1
  const at = add(sole(body, k), across, out * side)
  return [at[0], at[1], Math.max(BAND, at[2] - BAND)]
}

/** From under a sole up to a hand, outside the foot, the leg and the hip. */
function riser(body: Body, k: Side): Gear[] {
  const hand = palm(body, k)
  const foot = underSole(body, k, 0.065)
  const beside: V3 = [foot[0], sign(k) * 0.2, foot[2] + 0.04]
  const high = lerp(beside, hand, 0.55)
  const middle: V3 = [high[0], sign(k) * 0.215, high[2]]
  return strand([underSole(body, k, 0), foot, beside, middle, hand])
}

/** The `band` of an animation: stood on or looped round a foot, with both ends in the hands. */
function bodyBand(band: boolean | 'shoulders' | 'near', { body }: Figure): Equipment {
  if (band === 'near') {
    // One foot in the loop, its two ends in the two hands.
    const [outer, inner] = [underSole(body, 'L', 0.07), underSole(body, 'L', -0.07)]
    return { gear: strand([palm(body, 'L'), outer, inner, palm(body, 'R')]) }
  }
  const gear = [
    ...SIDES.flatMap((k) => riser(body, k)),
    ...strand([underSole(body, 'L', 0), underSole(body, 'R', 0)]),
  ]
  if (band === 'shoulders') {
    const { neck, chest } = body
    // From each hand over the shoulder and across the upper back, behind the neck.
    const upper = (k: Side, out: number, back: number, up: number): V3 =>
      add(add(add(neck, chest.l, -sign(k) * out), chest.f, -back), chest.u, up)
    gear.push(
      ...strand([
        palm(body, 'L'),
        upper('L', 0.14, 0, 0.055),
        upper('L', 0.08, 0.095, 0.02),
        upper('R', 0.08, 0.095, 0.02),
        upper('R', 0.14, 0, 0.055),
        palm(body, 'R'),
      ]),
    )
  }
  return { gear }
}

/** A band from hand to hand, with its ends showing past the fists. */
function handBand({ body }: Figure, front: boolean): Equipment {
  const [l, r] = [palm(body, 'L'), palm(body, 'R')]
  const out = unit(sub(l, r))
  const [from, to] = [add(l, out, 0.06), add(r, out, -0.06)]
  // Seen from the front, a band at chest height passes in front of the chest.
  const chest = front && l[2] > body.hip[2] && l[2] < body.neck[2]
  const bow = (u: number): V3 => {
    const p = lerp(l, r, u)
    return [p[0], Math.min(p[1], -0.15), p[2]]
  }
  const middle = chest ? [bow(0.2), bow(0.8)] : [lerp(l, r, 0.5)]
  return { gear: strand([from, l, ...middle, r, to], BAND, 0.25) }
}

/** A post from the floor with an arm to the tying point at `at`. A post close to the figure stands
 * on the far side, so that it does not stand in the way of the view. */
function post(at: V3, near: boolean, r: number): Gear[] {
  const y = near ? 0.34 : at[1]
  const top: V3 = [at[0], y, at[2]]
  return [
    rod([at[0], y, 0], add(top, [0, 0, 1], 0.04), r),
    ...(near ? [rod(top, at, r * 0.7)] : []),
  ]
}

const isNear = (x: number, { body }: Figure) => Math.abs(x - body.hip[0]) < 0.6

/** Where a band is tied: on a post, or on a short bar when it is high. */
function mount(at: V3, figure: Figure): Gear[] {
  const knot = rod(at, at, 0.028)
  if (at[2] < 1.5) return [...post(at, isNear(at[0], figure), 0.025), knot]
  return [handle(at, [0, 1, 0], 0.12), rod(add(at, [0, 0, 1], 0.18), at, 0.012), knot]
}

function sideBand(
  { at, to }: { at: readonly [number, number]; to: 'hands' | 'foot' | 'ankle' },
  figure: Figure,
): Equipment {
  const { body } = figure
  if (to === 'foot') {
    // Hanging from the bar, under the near foot, outside the head, the shoulder and the leg.
    const foot = underSole(body, 'L', 0.065)
    const knee = body.legs.L.mid
    return {
      gear: strand([flat(at, -0.24), [knee[0], -0.22, knee[2]], foot, underSole(body, 'L', -0.06)]),
    }
  }
  const tie = flat(at)
  if (to === 'ankle') {
    const { end } = body.legs.L
    const side = Math.sign(tie[0] - end[0]) * 0.055
    const ring = (x: number, y: number): V3 => add(end, [x, y, 0.01])
    return {
      gear: [
        ...mount(tie, figure),
        ...strand([tie, ring(side, 0)]),
        ...strand([ring(side, 0), ring(0, -0.055), ring(-side, 0), ring(0, 0.055), ring(side, 0)]),
      ],
    }
  }
  return {
    gear: [...mount(tie, figure), ...SIDES.flatMap((k) => strand([tie, palm(body, k)]))],
  }
}

/** From a tying point to a hand, seen from the front. To the hand of the other side it passes in
 * front of the body. */
function frontStrand(
  at: readonly [number, number],
  side: Side,
  { body }: Figure,
  r: number,
): { hand: V3; tie: V3; gear: Gear[] } {
  const hand = palm(body, side)
  // Seen from the front, the left of the figure is toward +x.
  const across = at[0] > 0 !== (side === 'L')
  const tie = flat(at, across ? -0.24 : hand[1])
  const near = lerp(tie, hand, 0.8)
  const points = across ? [tie, [near[0], -0.22, near[2]] as V3, hand] : [tie, hand]
  return { hand, tie, gear: strand(points, r, 0.3) }
}

/** A loop round both legs just above the knees. */
function legLoop({ body }: Figure): Equipment {
  const at = (k: Side) => lerp(body.legs[k].root, body.legs[k].mid, 0.8)
  const [l, r] = [at('L'), at('R')]
  const across = unit(sub(l, r))
  const around = (p: V3, out: number, ahead: number) =>
    add(add(p, across, out), body.pelvis.f, ahead)
  const loop = [
    around(l, 0.076, 0),
    around(l, 0.02, 0.076),
    around(r, -0.02, 0.076),
    around(r, -0.076, 0),
    around(r, -0.02, -0.076),
    around(l, 0.02, -0.076),
    around(l, 0.076, 0),
  ]
  return { gear: strand(loop, 0.015) }
}

/** A loop round the middle of both feet. */
function footLoop({ body }: Figure): Equipment {
  const point = (k: Side, out: number, up: number) => add(underSole(body, k, out), [0, 0, up])
  // Over the laces, clear of the shoe.
  const over = 0.095
  return {
    gear: strand([
      point('L', 0.055, 0),
      point('L', 0.06, over),
      point('R', 0.06, over),
      point('R', 0.055, 0),
      point('R', -0.04, 0),
      point('L', -0.04, 0),
      point('L', 0.055, 0),
    ]),
  }
}

/** How far the rope has turned, in radians from over the head, going forward and down. */
function ropeAngle(animation: ExerciseAnimation, t: number): number {
  if (animation.catalogId !== 'double-unders') return 2 * Math.PI * t
  // Twice under the feet in one jump: fast in the air, slow on the ground.
  const [from, to] = [0.35, 0.65]
  if (t >= from && t <= to) return Math.PI * (1 + (2 * (t - from)) / (to - from))
  const past = (t < from ? t + 1 : t) - to
  return Math.PI * (3 + (2 * past) / (1 - to + from))
}

/** Half a rope from a hand to its far end: how far to the side, and how far along the way. */
const ROPE = [
  [0.34, 0.33],
  [0.4, 0.68],
  [0.32, 0.92],
  [0.16, 0.99],
  [0, 1],
] as const

function jumpRope({ animation, t, body }: Figure): Equipment {
  const angle = ropeAngle(animation, t)
  const top = body.head[2] + 0.3
  const floor = 0.012
  const [middle, half] = [(top + floor) / 2, (top - floor) / 2]
  const far: V3 = [
    body.hip[0] - 0.55 * Math.sin(angle),
    0,
    Math.max(floor, middle + half * Math.cos(angle)),
  ]
  const side = (k: Side): V3[] => [
    palm(body, k),
    ...ROPE.map(([out, way]): V3 => {
      const p = lerp(palm(body, k), far, way)
      return [p[0], sign(k) * out, p[2]]
    }),
  ]
  return {
    gear: [
      ...SIDES.map((k) => handle(palm(body, k), [1, 0, 0], 0.06)),
      ...strand([...side('L'), ...side('R').reverse().slice(1)], 0.009, 0.5),
    ],
  }
}

/** The handle of a cable bar or of a machine. */
function barEnd(_: unknown, { animation, body }: Figure): Equipment {
  // With a barbell in the hands there is nothing more to see than the bar.
  if (animation.keys.some((key) => key.bar)) {
    return { gear: SIDES.map((k) => handle(palm(body, k), [0, 1, 0], 0.02)) }
  }
  // A neutral grip: two handles with the palms facing, joined above.
  if (animation.catalogId === 'neutral-grip-pulldown') {
    const top = add(between(body), [0, 0, 1], 0.13)
    return {
      gear: SIDES.flatMap((k) => [
        handle(palm(body, k), [1, 0, 0]),
        rod(palm(body, k), top, 0.012),
      ]),
    }
  }
  // A press or a row machine has a handle on each side of the chest.
  if (animation.props?.some(({ kind }) => kind === 'chestPress' || kind === 'rowMachine')) {
    return { gear: SIDES.map((k) => handle(palm(body, k))) }
  }
  const [l, r] = [palm(body, 'L'), palm(body, 'R')]
  const out = unit(sub(l, r))
  return { gear: [rod(add(l, out, 0.1), add(r, out, -0.1), BAR)] }
}

function sideCable({ at }: { at: readonly [number, number] }, figure: Figure): Equipment {
  const { animation, body } = figure
  const stack = (top: V3, near: boolean): Gear[] => [
    ...post(top, near, 0.03),
    { kind: 'rod', a: top, b: top, r: 0.045, tone: 'light' },
  ]
  // A crossover has a pulley at each side, so no cable passes through the body.
  if (animation.catalogId === 'cable-fly') {
    return {
      gear: SIDES.flatMap((k) => {
        const top = flat(at, sign(k) * 0.75)
        const hand = palm(body, k)
        return [...stack(top, false), ...strand([top, hand], CABLE, 1), handle(hand, [0, 0, 1])]
      }),
    }
  }
  const top = flat(at)
  const gear = stack(top, isNear(at[0], figure))
  const { loadSide } = animation
  const end = loadSide ? palm(body, loadSide) : between(body)
  if (loadSide) gear.push(handle(end))
  // With a bar the cable ends at its middle, otherwise at a rope for both hands.
  const bar = loadSide || animation.props?.some(({ kind }) => kind === 'barEnd')
  const knot = bar ? end : add(end, unit(sub(top, end)), 0.16)
  gear.push(...strand([top, knot], CABLE, 0.5))
  if (!bar) {
    gear.push(rod(knot, knot, 0.022))
    for (const k of SIDES) gear.push(...strand([knot, palm(body, k)], 0.012))
  }
  return { gear }
}

/** A barbell with one end on the floor, at `at`. */
function anchoredBar(
  { at, gripEnd }: { at: readonly [number, number]; gripEnd?: boolean },
  { body }: Figure,
): Equipment {
  // One hand holds the very end, or both hold a handle under the bar.
  const hand = gripEnd ? palm(body, 'L') : between(body)
  const pivot = flat(at, hand[1])
  const along = unit(sub(hand, pivot))
  const plate = add(hand, along, gripEnd ? -0.22 : 0.19)
  const end = add(hand, along, gripEnd ? 0.05 : 0.27)
  const half = lerp(pivot, plate, 0.5)
  const gear: Gear[] = [
    {
      kind: 'box',
      min: [at[0] - 0.09, hand[1] - 0.08, 0],
      max: [at[0] + 0.09, hand[1] + 0.08, 0.06],
    },
    rod(pivot, half, 0.016),
    rod(half, plate, 0.016),
    rod(plate, end, 0.026),
    { kind: 'disc', at: plate, axis: along, r: 0.16, thick: 0.06 },
  ]
  if (!gripEnd) {
    const [l, r] = [palm(body, 'L'), palm(body, 'R')]
    const out = unit(sub(l, r))
    gear.push(rod(add(l, out, 0.05), add(r, out, -0.05), BAR))
  }
  return { gear }
}

function parallelBars(_: unknown, { animation, body }: Figure): Equipment {
  return {
    gear: SIDES.flatMap((k) => {
      const [x, , z] = firstGrip(animation, k)
      const y = body.arms[k].end[1]
      const ends: V3[] = [
        [x - 0.3, y, z],
        [x + 0.3, y, z],
      ]
      return [
        rod(ends[0] as V3, ends[1] as V3, 0.022),
        ...ends.map((top) => rod([top[0], y, 0], top, 0.022)),
      ]
    }),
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

export const lines = {
  bar: {
    side: (_, { skeleton }) => (skeleton.bar ? { gear: barbell(flat(skeleton.bar)) } : {}),
  },
  band: { side: bodyBand },
  props: {
    pullupBar: {
      side: (prop, { animation }) => {
        const grip = flat(skeletonAt(animation, 0).sides[prop.grip ?? 'R'].wrist)
        const end = (y: number): V3 => add(grip, [0, 1, 0], y)
        return { gear: [{ kind: 'rod', a: end(-0.6), b: end(0.6), r: 0.018 }] }
      },
      front: (_, { animation }) => {
        const { sides } = frontSkeletonAt(animation, 0)
        const grips = SIDES.map((k) => lerp(flat(sides[k].wrist), flat(sides[k].handTip), GRIP))
        const half = Math.max(...grips.map(([x]) => Math.abs(x))) + 0.22
        const z = grips.reduce((sum, p) => sum + p[2] / 2, 0)
        return { gear: [rod([-half, -0.05, z], [half, -0.05, z], BAR)] }
      },
    },
    cable: {
      side: sideCable,
      front: ({ at }, figure) => {
        const { hand, tie, gear } = frontStrand(at, figure.animation.loadSide ?? 'R', figure, CABLE)
        const pulley: Gear = { kind: 'rod', a: tie, b: tie, r: 0.045, tone: 'light' }
        return { gear: [...post(tie, false, 0.03), pulley, ...gear, handle(hand)] }
      },
    },
    parallelBars: { side: parallelBars },
    barEnd: { side: barEnd },
    anchoredBar: { side: anchoredBar },
    band: {
      side: (_, figure) => handBand(figure, false),
      front: (_, figure) => handBand(figure, true),
    },
    bandAnchor: {
      side: sideBand,
      front: ({ at }, figure) => {
        const { tie, gear } = frontStrand(at, figure.animation.loadSide ?? 'L', figure, BAND)
        return { gear: [...mount(tie, figure), ...gear] }
      },
    },
    legBand: {
      side: (_, figure) => legLoop(figure),
      front: (_, figure) => legLoop(figure),
    },
    footBand: {
      side: (_, figure) => footLoop(figure),
      front: (_, figure) => footLoop(figure),
    },
    rope: { side: (_, figure) => jumpRope(figure) },
  },
} satisfies Area
