import type { SceneChecks } from '../checks/types'
import { add, dot, lerp, sub, type Body, type Gear, type Side, type V3 } from '../body'
import { onBar, squats } from '../poses'
import { authored } from '../scene'

// Standing on the band, with its ends held at the shoulders. It runs up outside the feet and gives way
// to the knees where they open over the toes.
const ROOM = 0.085
function strand({ arms, legs }: Pick<Body, 'arms' | 'legs'>, k: Side): V3[] {
  const out = k === 'L' ? -1 : 1
  const { root, mid, end } = legs[k]
  const beside = ([x, y, z]: V3): V3 => {
    const wide = [
      [root, mid],
      [mid, end],
    ].map(([a, b]) => {
      const [p, way] = [sub([x, y, z], a as V3), sub(b as V3, a as V3)]
      const flat: V3 = [way[0], 0, way[2]]
      const share = Math.max(0, Math.min(1, dot(p, flat) / (dot(flat, flat) || 1)))
      const near = lerp(a as V3, b as V3, share)
      const off = Math.hypot(near[0] - x, near[2] - z)
      return off < ROOM ? out * near[1] + Math.sqrt(ROOM ** 2 - off ** 2) : 0
    })
    return [x, out * Math.max(out * y, ...wide), z]
  }
  const sole: V3 = [end[0] - 0.04, end[1], 0.011]
  const edge = add(sole, [0, out * 0.075, 0.01])
  const hand = lerp(arms[k].end, arms[k].tip, 0.35)
  const up = [0.15, 0.3, 0.45, 0.6, 0.75].map((share) => beside(lerp(edge, hand, share)))
  return [sole, ...taut([edge, ...up, hand], out)]
}
/** Pulled tight: straight from the foot to where the leg pushes it out most, and on to the hand. */
function taut(line: V3[], out: number): V3[] {
  const at = (i: number) => line[i] as V3
  return line.map(([x, y, z], i) => {
    let wide = out * y
    for (let a = 0; a < i; a += 1) {
      for (let b = i + 1; b < line.length; b += 1) {
        wide = Math.max(wide, out * lerp(at(a), at(b), (z - at(a)[2]) / (at(b)[2] - at(a)[2]))[1])
      }
    }
    return [x, out * wide, z]
  })
}
const band = (body: Pick<Body, 'arms' | 'legs'>): Gear[] => {
  const [left, right] = [strand(body, 'L'), strand(body, 'R')]
  const line = [...left.reverse(), ...right]
  // The left strand passes on the near side of the leg and the arm, the right one beyond them, and what
  // lies on the floor is under the shoes.
  const backOf = (i: number) => (i < left.length - 2 ? -0.3 : 0.3)
  return line.slice(1).map((b, i) => ({
    kind: 'band',
    points: [line[i] as V3, b],
    r: 0.011,
    back: backOf(i),
    name: 'band',
  }))
}

export const scene = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: squats({
      height: 0.4,
      lean: 22,
      hands: () => onBar(0.12, 0.02, 0.56, [-0.6, 0.05, -1]),
    }),
    gear: band,
  },
  { camera: { yaw: 35, pitch: 9 }, still: 0.5, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'band' },
    { hand: 'R', what: 'band' },
  ],
}
