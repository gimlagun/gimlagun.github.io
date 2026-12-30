import {
  add,
  cross,
  HIP,
  lerp,
  RAD,
  sub,
  unit,
  type Body,
  type Gear,
  type Side,
  type V3,
} from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { layers } from '../overhead'
import { bothSides, feet, flat, onHips, onToes, spot, type Foot, type Pose } from '../poses'
import { authored } from '../scene'

// Standing tall with a loop band round the middle of both feet. One knee comes up to hip height, waits
// for a second and goes down slowly, while the other foot stands on the band. Then the other side.
const WIDE = 0.1
const both = {
  L: flat(spot('L', -0.1, { out: WIDE, toesOut: 3 })),
  R: flat(spot('R', -0.1, { out: WIDE, toesOut: 3 })),
}
const [THIGH, SHIN] = [0.4, 0.429]

/** The left foot under a knee that is raised by `angle` degrees, with the toes up. */
function raised(hip: V3, angle: number, up: number): Foot {
  const knee = add(hip, [-Math.sin(angle * RAD), 0, -Math.cos(angle * RAD)], THIGH)
  // The shin hangs down from the knee, a trace forward against the pull of the band.
  const ankle: V3 = [knee[0] + SHIN * Math.sin(4 * RAD), -WIDE, knee[2] - SHIN * Math.cos(4 * RAD)]
  const { toes, instep } = onToes(spot('L', 0, { toesOut: 3 }), -16 * up)
  return { at: ankle, toes, instep, heel: 0, ankle }
}

function marching(up: number): Pose {
  // The weight goes over the standing foot.
  const hip: V3 = [0.005, 0.035 * up, 0.908]
  const lifted = raised(add(hip, [0, -HIP, 0]), 90 * up, up)
  const foot: Foot = {
    ...lifted,
    at: up > 0 ? lerp(both.L.at, lifted.at, Math.min(1, up * 4)) : both.L.at,
  }
  return {
    hip,
    pelvis: {},
    chest: {},
    ...feet({ L: foot, R: both.R }),
    knees: [-1, 0, 0],
    ...onHips,
  }
}

const camera = { yaw: 38, pitch: 9 }
const { at: painted, depth } = layers(camera)
/** A corner of the band round the middle of a foot, just clear of the sole or of the laces: on the side
 * toward the viewer at `side` -1 and beyond the foot at 1. */
function corner({ end, shoe }: Body['legs'][Side], side: 1 | -1, high: boolean): V3 {
  const along = unit(sub(shoe[2] as V3, shoe[1] as V3))
  const across = unit(cross(along, [0, 0, 1]))
  const top = unit(cross(across, along))
  return add(add(add(end, along, 0.055), across, side * 0.052), top, high ? 0.012 : -0.073)
}

type Strand = readonly [V3, V3, V3, V3]
/** The band over or under both feet, from the near side of the left one to the far side of the right one.
 * Where it is taut between two other corners, it does not touch the corner between them. */
function strand({ L, R }: Body['legs'], high: boolean): Strand {
  const all: Strand = [
    corner(L, -1, high),
    corner(L, 1, high),
    corner(R, -1, high),
    corner(R, 1, high),
  ]
  const up = high ? 1 : -1
  const taut = (p: V3, spans: [V3, V3][]) =>
    spans
      .map(([a, b]) => lerp(a, b, (p[1] - a[1]) / (b[1] - a[1])))
      .reduce((most, q) => (up * q[2] > up * most[2] ? q : most), p)
  const [a, b, c, d] = all
  return [
    a,
    taut(b, [
      [a, c],
      [a, d],
    ]),
    taut(c, [
      [b, d],
      [a, d],
    ]),
    d,
  ]
}

/** How many pieces the band has between the feet, above and below. */
const PIECES = 5

/** The band lies round both feet like a belt, always in the same pieces. */
function band({ legs }: Pick<Body, 'legs'>): Gear[] {
  const level = ({ mid, end }: Body['legs'][Side]) => depth(lerp(mid, end, 0.5))
  const [left, right] = [level(legs.L), level(legs.R)]
  const piece = (a: V3, b: V3, layer: number) =>
    painted({ kind: 'band', points: [a, b], r: 0.015, name: 'band' }, layer)
  // It covers the laces and the near side of a foot, and the foot covers what is under its sole or beyond
  // it. Between the feet it is behind the left one, nearest to the viewer, and in front of the right one,
  // until that one comes forward.
  const across = ([a, b, c, d]: Strand, front: 1 | -1) => {
    const between = left < right ? (left + right) / 2 : front === 1 ? right - 0.01 : left + 0.01
    const at = (i: number) => lerp(b, c, i / PIECES)
    return [
      piece(a, b, left - front * 0.01),
      ...Array.from({ length: PIECES }, (_, i) => piece(at(i), at(i + 1), between)),
      piece(c, d, right - front * 0.01),
    ]
  }
  const [over, under] = [strand(legs, true), strand(legs, false)]
  return [
    ...across(over, 1),
    ...across(under, -1),
    piece(under[0], over[0], left - 0.01),
    piece(under[3], over[3], right + 0.01),
  ]
}

export const scene = authored(
  bothSides({
    handsOnChest: true,
    gear: band,
    keys: dense(
      48,
      (t) =>
        marching(
          ease(
            [
              [0.02, 0],
              [0.13, 1],
              [0.3, 1],
              [0.48, 0],
            ],
            t,
          ),
        ),
      0.5,
    ),
  }),
  { camera, still: 0.2, reps: 2 },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'footR', from: 0.98, to: 0.52 },
    { point: 'footL', from: 0.48, to: 0.02 },
    { point: 'handL', on: 'torso' },
    { point: 'handR', on: 'torso' },
  ],
  holds: [],
}
