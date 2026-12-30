import type { SceneChecks } from '../checks/types'
import { add, cross, lerp, sub, unit, type Body, type Gear, type V3 } from '../body'
import { dense, ease } from '../keys'
import { bothSides, clasped, feet, kneesOver, onToes, spot, squat, turned } from '../poses'
import { authored } from '../scene'

// Facing the viewer, in a shallow squat that stays as deep: the left foot steps out, the right one
// follows, and the band never goes slack. Then the same to the right.
const NARROW = 0.17
const STEP = 0.27
const LIFT = 0.05

/** How far a foot is up at a time of its step. */
const lift = (t: number, from: number, to: number) =>
  t > from && t < to ? LIFT * Math.sin((Math.PI * (t - from)) / (to - from)) ** 2 : 0

const step = (t: number) => {
  // Out to the left, from the middle of the picture. The left side is toward -y before the turn.
  const left = ease(
    [
      [0.03, NARROW - STEP / 2],
      [0.19, NARROW + STEP / 2],
      [0.9, NARROW + STEP / 2],
    ],
    t,
  )
  const right = ease(
    [
      [0.26, NARROW + STEP / 2],
      [0.42, NARROW - STEP / 2],
      [0.9, NARROW - STEP / 2],
    ],
    t,
  )
  const hips = ease(
    [
      [0, -STEP / 2],
      [0.1, -STEP / 2 + 0.05],
      [0.36, STEP / 2 - 0.03],
      [0.45, STEP / 2],
      [0.9, STEP / 2],
    ],
    t,
  )
  const on = {
    L: onToes(spot('L', 0, { out: left, z: lift(t, 0.03, 0.19), toesOut: 3 }), 0),
    R: onToes(spot('R', 0, { out: right, z: lift(t, 0.26, 0.42), toesOut: 3 }), 0),
  }
  const low = squat({ on: { L: spot('L', 0), R: spot('R', 0) }, height: 0.73, lean: 28 })
  const hip: V3 = [low.hip[0], -hips, low.hip[2]]
  return {
    ...low,
    ...feet(on),
    hip,
    knees: kneesOver(hip, low.pelvis, on),
    face: { pitch: 8 },
    ...clasped(0.28, -0.14),
  }
}
/** Around both thighs just above the knees, square to each thigh. */
const band = ({ legs: { L, R } }: Pick<Body, 'legs'>): Gear[] => {
  const across = unit(sub(L.mid, R.mid))
  const around = ({ root, mid }: Body['legs']['L'], out: number, ahead: number) => {
    const front = unit(cross(across, unit(sub(mid, root))))
    return add(add(lerp(root, mid, 0.8), across, out), front, ahead)
  }
  const loop = [
    around(L, 0.08, 0),
    around(L, 0.03, 0.08),
    around(R, -0.03, 0.08),
    around(R, -0.08, 0),
    around(R, -0.03, -0.08),
    around(L, 0.03, -0.08),
  ]
  return loop.map((from, i) => ({
    kind: 'band',
    points: [from, loop[(i + 1) % loop.length] as V3],
    r: 0.015,
    name: 'legBand',
  }))
}
const keys = dense(24, step, 0.5).map((key) => turned(key, 90, { handsOnChest: true }))

export const scene = authored(bothSides({ handsOnChest: true, keys, gear: band }, 90), {
  camera: { yaw: 14, pitch: 9 },
  still: 0.22,
  shows: 'both',
})

export const checks: SceneChecks = {
  planted: [
    { point: 'footR', from: 0.94, to: 0.25 },
    { point: 'footL', from: 0.2, to: 0.75 },
    { point: 'footR', from: 0.43, to: 0.52 },
    { point: 'footL', from: 0.93, to: 0.02 },
    { point: 'handL', on: 'handR' },
  ],
  holds: [],
  touching: [{ parts: ['handL', 'handR'], upTo: 6 }],
}
