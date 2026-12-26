// What the exercises on a pulley or against a band share: the column with its pulley, a cable that is
// always one straight line, and what the hands hold at its end. Figures face -x, the pulley in front.
import { MANNEQUIN } from '@/lib/exerciseAnimation'
import {
  add,
  cross,
  lerp,
  RAD,
  SHOULDER,
  sub,
  unit,
  type Body,
  type Gear,
  type Side,
  type V3,
} from './body'
import type { Camera } from './draw'
import { layers, palm, pressing, type Reach } from './overhead'

type Arms = Pick<Body, 'arms'>
const SIDES = ['L', 'R'] as const

/** Pulled in under a second, held for a moment and let back slower. */
export const PULL: [number, number][] = [
  [0.03, 0],
  [0.4, 1],
  [0.5, 1],
  [0.97, 0],
]

const CABLE = 0.007
/** Half the thickness of a band. */
export const BAND = 0.012

const named = (name: string, items: Gear[]): Gear[] => items.map((item) => ({ ...item, name }))
const rod = (a: V3, b: V3, r: number, rest: { back?: number; tone?: 'light' } = {}): Gear => ({
  kind: 'rod',
  a,
  b,
  r,
  ...rest,
})

/** Straight from `from` to `to`, in pieces that each pass in front of or behind the body. */
export const taut = (from: V3, to: V3, { name = 'cable', r = CABLE, count = 4 } = {}): Gear[] =>
  named(
    name,
    Array.from({ length: count }, (_, i) =>
      rod(lerp(from, to, i / count), lerp(from, to, (i + 1) / count), r),
    ),
  )

/** A pulley, or the anchor of a band, on a column from the floor. The column stands `behind` it, away
 * from the figure, and goes on over a low pulley. From far behind an arm reaches out to it. */
export const pulley = (at: V3, behind: V3 = [-0.06, 0, 0]): Gear[] => {
  const [x, y, z] = add(at, behind)
  return named('column', [
    rod([x, y, 0], [x, y, Math.max(1.5, z + 0.05)], 0.03),
    ...(Math.hypot(...behind) > 0.1 ? [rod([x, y, z], at, 0.022)] : []),
    rod(at, at, 0.045, { tone: 'light' }),
  ])
}

/** A bar across both hands, `past` them on each side, with the cable to its middle. */
export function cableBar(camera: Camera, body: Arms, from: V3, past = 0.08): Gear[] {
  const { at: painted, depth, hand, inHand } = layers(camera)
  const [l, r] = [palm(body, 'L'), palm(body, 'R')]
  const way = unit(sub(r, l))
  const at = (p: V3, along: number) => add(p, way, along)
  const near = hand(body, 'L') < hand(body, 'R') ? 'L' : 'R'
  // What sticks out of a fist covers it on the near side and lies behind it on the far one.
  const end = (k: Side, fist: V3, side: 1 | -1): Gear => {
    const tip = at(fist, side * past)
    const over = depth(tip) < depth(fist) ? -1 : 1
    return painted(rod(at(fist, side * 0.05), tip, 0.016), hand(body, k) + over * 0.004)
  }
  return [
    ...taut(from, lerp(l, r, 0.5)),
    ...named('bar', [
      end('L', l, -1),
      inHand(body, 'L', rod(at(l, -0.05), at(l, 0.05), 0.016)),
      // Under the nearer arm and over the rest of the body, also where a thigh comes near.
      inHand(body, near, rod(at(l, 0.05), at(r, -0.05), 0.016)),
      inHand(body, 'R', rod(at(r, -0.05), at(r, 0.05), 0.016)),
      end('R', r, 1),
    ]),
  ]
}

/** A rope whose two ends, `long` each, leave the fists and meet in a knot on the line of the cable.
 * With the head between them (`aroundHead`) each end stays in the paint order of its own hand. */
export function cableRope(
  camera: Camera,
  body: Arms,
  from: V3,
  { long = 0.3, aroundHead = false } = {},
): Gear[] {
  const { inHand } = layers(camera)
  const middle = lerp(palm(body, 'L'), palm(body, 'R'), 0.5)
  const apart = Math.hypot(...sub(palm(body, 'L'), middle))
  const knot = add(
    middle,
    unit(sub(from, middle)),
    Math.sqrt(Math.max(0.01, long ** 2 - apart ** 2)),
  )
  const half = (k: Side): Gear[] => {
    const hand = palm(body, k)
    const end = add(hand, unit(sub(hand, knot)), 0.05)
    const [middle, inside] = [lerp(knot, hand, 0.4), lerp(knot, hand, 0.8)]
    const strand = [rod(knot, middle, 0.012), rod(middle, inside, 0.012)]
    return [
      ...(aroundHead ? strand.map((item) => inHand(body, k, item)) : strand),
      inHand(body, k, rod(inside, end, 0.012)),
      inHand(body, k, rod(end, end, 0.02)),
    ]
  }
  return [...taut(from, knot), ...named('rope', [rod(knot, knot, 0.02), ...SIDES.flatMap(half)])]
}

/** A handle in one fist, across `axis`, with two straps to the end of its own cable or band: `handleL`
 * on `cableL`. */
export function stirrup(
  camera: Camera,
  body: Arms,
  k: Side,
  from: V3,
  { axis = [0, 1, 0] as V3, line = 'cable', r = CABLE } = {},
): Gear[] {
  const { inHand } = layers(camera)
  const hand = palm(body, k)
  const toward = unit(sub(from, hand))
  const ring = add(hand, toward, 0.1)
  // Square to the pull, as near to `axis` as that goes.
  const way = unit(cross(cross(toward, axis), toward))
  const [a, b] = [add(hand, way, -0.06), add(hand, way, 0.06)]
  return [
    ...taut(from, ring, { name: `${line}${k}`, r }),
    ...named(
      `handle${k}`,
      [rod(ring, a, 0.008), rod(ring, b, 0.008), rod(a, b, 0.016)].map((item) =>
        inHand(body, k, item),
      ),
    ),
  ]
}

/** A band from fist to fist, with its ends showing past them. `back` moves what is between the fists in
 * the paint order: below 0 for a band that stays in front of the arms. */
export function bandBetween(camera: Camera, body: Arms, back = 0): Gear[] {
  const { inHand } = layers(camera)
  const [l, r] = [palm(body, 'L'), palm(body, 'R')]
  const way = unit(sub(r, l))
  const at = (p: V3, along: number) => add(p, way, along)
  return named('band', [
    ...taut(at(l, 0.05), at(r, -0.05), { r: BAND, count: 5 }).map((item) => ({ ...item, back })),
    inHand(body, 'L', rod(at(l, -0.08), at(l, 0.05), BAND)),
    inHand(body, 'R', rod(at(r, -0.05), at(r, 0.08), BAND)),
  ])
}

/** Hands of upper arms that stay at the sides while the forearms turn. `fore` and `upper` are degrees in
 * space, for a chest at `lean`: 0 hangs straight down and 90 is level ahead. `apart` is from the middle
 * to an elbow and to a hand. For movements with `handsOnChest`. */
export function pinned(
  fore: number,
  { upper, apart, lean }: { upper: number; apart: [elbow: number, hand: number]; lean: number },
) {
  const bone = (from: number, to: number, long: number, angle: number): Reach => {
    const flat = Math.sqrt(long ** 2 - (to - from) ** 2)
    const turn = (angle + lean) * RAD
    return [flat * Math.sin(turn), to - from, -flat * Math.cos(turn)]
  }
  const a = bone(SHOULDER, apart[0], MANNEQUIN.upperArm, upper)
  const b = bone(apart[0], apart[1], MANNEQUIN.forearm, fore)
  return pressing([a[0] + b[0], apart[1], a[2] + b[2]], a, lean)
}

/** Painted behind the whole body. */
const BEHIND = 3

/** A pulldown station for a sitter who faces its column: a seat, a roller over the thighs, and an arm
 * over the head that ends in the pulley `at`. */
export function pulldownStation({ hip, legs }: Pick<Body, 'hip' | 'legs'>, at: V3): Gear[] {
  const knee = lerp(legs.L.mid, legs.R.mid, 0.5)
  const [column, seat, top] = [knee[0] - 0.42, hip[2] - 0.115, at[2] + 0.09]
  const roller = add(lerp(knee, hip, 0.3), [0, 0, 0.125])
  const light = { tone: 'light' } as const
  const under = { tone: 'light', back: BEHIND } as const
  return named('machine', [
    rod([column, 0, 0], [column, 0, top], 0.03, light),
    rod([column, 0, top], [at[0], 0, top], 0.026, light),
    rod([at[0], 0, top], at, 0.018, light),
    rod(at, at, 0.045),
    rod([column, 0, 0.03], [hip[0] + 0.12, 0, 0.03], 0.028, under),
    rod([hip[0], 0, 0.03], [hip[0], 0, seat - 0.05], 0.028, under),
    {
      kind: 'slab',
      a: [hip[0] - 0.18, 0, seat - 0.035],
      b: [hip[0] + 0.17, 0, seat - 0.035],
      across: [0, 1, 0],
      wide: 0.34,
      thick: 0.07,
      back: BEHIND,
    },
    rod([column, 0, roller[2]], roller, 0.02, light),
    // In two halves, each over its own thigh.
    ...[-0.24, 0.24].map((y) => rod(roller, add(roller, [0, y, 0]), 0.05, { back: -0.12 })),
  ])
}
