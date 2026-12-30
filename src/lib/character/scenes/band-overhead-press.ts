import type { SceneChecks } from '../checks/types'
import { add, dot, lerp, sub, type Body, type Gear, type Side, type V3 } from '../body'
import { dense, ease } from '../keys'
import { along, layers, palm, PRESS, pressing, standing, type Reach } from '../overhead'
import { authored } from '../scene'

// Standing on the band, with its handles at the shoulders and the elbows in front of the ribs. Each half
// runs up outside the leg and the arm, tight all loop long.
const PATH: [number, Reach][] = [
  [0, [0.14, 0.25, 0.03]],
  [0.5, [0.11, 0.275, 0.29]],
  [1, [0, 0.235, 0.535]],
]
const BAND = 0.011
const camera = { yaw: 56, pitch: 8 }
const { inHand } = layers(camera)

/** From under a foot to the hand, straight except where the leg or the arm pushes it out. */
function strand(body: Pick<Body, 'arms' | 'legs'>, k: Side): V3[] {
  const out = k === 'L' ? -1 : 1
  const [arm, leg] = [body.arms[k], body.legs[k]]
  const limbs: [V3, V3, number][] = [
    [leg.root, leg.mid, 0.085],
    [leg.mid, leg.end, 0.07],
    [arm.root, arm.mid, 0.09],
    [arm.mid, arm.end, 0.055],
  ]
  const sole: V3 = [leg.end[0] - 0.04, leg.end[1], BAND]
  const edge = add(sole, [0, out * 0.075, 0.01])
  const hand = palm(body, k)
  const clear = ([x, y, z]: V3): V3 => {
    const wide = limbs.map(([a, b, r]) => {
      const [p, way] = [sub([x, y, z], a), sub(b, a)]
      const flat: V3 = [way[0], 0, way[2]]
      const share = Math.max(0, Math.min(1, dot(p, flat) / (dot(flat, flat) || 1)))
      const near = lerp(a, b, share)
      const off = Math.hypot(near[0] - x, near[2] - z)
      return off < r ? out * near[1] + Math.sqrt(r ** 2 - off ** 2) : 0
    })
    return [x, out * Math.max(out * y, ...wide), z]
  }
  const line = [
    edge,
    ...Array.from({ length: 11 }, (_, i) => clear(lerp(edge, hand, (i + 1) / 12.5))),
    hand,
  ]
  // Pulled tight between the places that push it out most.
  const at = (i: number) => line[i] as V3
  const taut = line.map(([x, y, z], i): V3 => {
    let wide = out * y
    for (let a = 0; a < i; a += 1) {
      for (let b = i + 1; b < line.length; b += 1) {
        wide = Math.max(wide, out * lerp(at(a), at(b), (z - at(a)[2]) / (at(b)[2] - at(a)[2]))[1])
      }
    }
    return [x, out * wide, z]
  })
  return [sole, ...taut]
}
const band = (body: Pick<Body, 'arms' | 'legs'>): Gear[] => {
  const half = (k: Side): Gear[] => {
    const line = strand(body, k)
    const hand = palm(body, k)
    return [
      ...line.slice(1).map((b, i): Gear => {
        const piece: Gear = { kind: 'band', points: [line[i] as V3, b], r: BAND }
        if (i === line.length - 2) return inHand(body, k, piece)
        // The near half passes in front of the leg and the arm, the far one beyond them, and what lies
        // on the floor is under the shoes.
        return { ...piece, back: k === 'L' && i > 1 ? -0.4 : 0.4 }
      }),
      inHand(body, k, {
        kind: 'rod',
        a: add(hand, [0, -0.065, 0]),
        b: add(hand, [0, 0.065, 0]),
        r: 0.018,
      }),
    ]
  }
  const under = (k: Side): V3 => strand(body, k)[0] as V3
  const floor: Gear = { kind: 'band', points: [under('L'), under('R')], r: BAND, back: 0.4 }
  return [...half('L'), ...half('R'), floor].map((item) => ({ ...item, name: 'band' }))
}

export const scene = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: dense(30, (t) => {
      const up = ease(PRESS, t)
      const hands = along(PATH, up)
      return {
        ...standing(hands, { share: 0.15 }),
        ...pressing(hands, [0.4 + 0.5 * up, 0.15 + 0.35 * up, -1 + 0.5 * up]),
      }
    }),
    gear: band,
  },
  { camera, still: 0.46, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'band' },
    { hand: 'R', what: 'band' },
  ],
}
