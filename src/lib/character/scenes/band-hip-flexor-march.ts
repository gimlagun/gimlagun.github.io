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
type Corner = { at: V3; y: number; z: number; k: Side; high: boolean }
/** Four corners round the middle of a foot, just clear of the sole and the laces. */
function corners({ end, shoe }: Body['legs'][Side], k: Side): Corner[] {
  const along = unit(sub(shoe[2] as V3, shoe[1] as V3))
  const across = unit(cross(along, [0, 0, 1]))
  const top = unit(cross(across, along))
  const middle = add(end, along, 0.055)
  return [-1, 1].flatMap((side) =>
    [false, true].map((high) => {
      const at = add(add(middle, across, side * 0.052), top, high ? 0.012 : -0.073)
      return { at, y: at[1], z: at[2], k, high }
    }),
  )
}

/** The band lies round both feet like a belt: the outline of the two, seen from the front. */
function band({ legs }: Pick<Body, 'legs'>): Gear[] {
  const sorted = [...corners(legs.L, 'L'), ...corners(legs.R, 'R')].sort(
    (a, b) => a.y - b.y || a.z - b.z,
  )
  const half = (list: Corner[]) => {
    const out: Corner[] = []
    for (const p of list) {
      for (let a = out.at(-2), b = out.at(-1); a && b; a = out.at(-2), b = out.at(-1)) {
        if ((b.y - a.y) * (p.z - a.z) - (b.z - a.z) * (p.y - a.y) > 0) break
        out.pop()
      }
      out.push(p)
    }
    return out.slice(0, -1)
  }
  const loop = [...half(sorted), ...half(sorted.reverse())]
  const [left, right] = [legs.L, legs.R].map(({ mid, end }) => depth(lerp(mid, end, 0.5))) as [
    number,
    number,
  ]
  const edge = WIDE - 0.05
  /** It covers the laces and the near side of a foot, and the foot covers what is under its sole or
   * beyond it. Between the feet it is behind the left one, nearest to the viewer, and in front of the
   * right one. */
  const layer = (from: Corner, to: Corner, y: number) => {
    if (from.high !== to.high && from.k === to.k) return from.k === 'L' ? left - 0.01 : right + 0.01
    const over = from.high && to.high
    if (y < -edge) return over ? left - 0.01 : left + 0.01
    if (y > edge) return over ? right - 0.01 : right + 0.01
    if (left < right) return (left + right) / 2
    return over ? right - 0.01 : left + 0.01
  }
  return loop.flatMap((from, i) => {
    const to = loop[(i + 1) % loop.length] as Corner
    const count = Math.max(1, Math.ceil(Math.hypot(...sub(to.at, from.at)) / 0.1))
    return Array.from({ length: count }, (_, k): Gear => {
      const [a, b] = [lerp(from.at, to.at, k / count), lerp(from.at, to.at, (k + 1) / count)]
      const item: Gear = { kind: 'band', points: [a, b], r: 0.015, name: 'band' }
      return painted(item, layer(from, to, (a[1] + b[1]) / 2))
    })
  })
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
  { camera, still: 0.2 },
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
