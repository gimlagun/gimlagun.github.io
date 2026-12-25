import { add, frameOf, RAD, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { equipped, feet, type Pose } from '../poses'
import { flatFoot, lyingSides, SPINE, withHead } from './glute-bridge'

// The upper back turns over the edge of a bench that stands across the body. At the top the body is
// level from shoulders to knees over upright shins; at the bottom the hips are just above the floor.
const BENCH = { from: -0.61, to: -0.31, top: 0.4 }
/** Of the back on the edge, down from the neck, and from there to the spine. */
const [DOWN, DEEP] = [0.15, 0.118]
const LOW = 68
const on = lyingSides((side) => flatFoot(0.4, side * 0.13))

const torso = (sit: number) => {
  const turn = { yaw: 180, pitch: -90 + sit }
  const { f, u } = frameOf(turn)
  const neck = add(add([BENCH.to, 0, BENCH.top], u, DOWN), f, DEEP)
  return { turn, f, u, neck, hip: add(neck, u, -SPINE) }
}
const thrust = (low: number): Pose => {
  const { turn, f, u, hip } = torso(LOW * low)
  // In the fold of the hips: it closes at the bottom and leaves the bar higher on the belly.
  const bar = add(add(hip, f, 0.14 + 0.03 * low), u, 0.02 + 0.14 * low)
  const hand = (side: number): V3 => [bar[0], side * 0.33, bar[2]]
  return {
    hip,
    pelvis: turn,
    chest: turn,
    face: { yaw: 180, pitch: -58 + 40 * low },
    ...feet(on),
    knees: [0.4, 0, 1],
    hands: lyingSides(hand),
    elbows: lyingSides((side) => [0, side, 0.3]),
  }
}
const movement: Movement = {
  grips: true,
  keys: dense(36, (t) =>
    thrust(
      ease(
        [
          [0.03, 1],
          [0.38, 0],
          [0.53, 0],
          [0.96, 1],
        ],
        t,
      ),
    ),
  ),
}
const lifted = equipped('hip-thrust', movement, {
  hints: { benchAcross: BENCH },
  camera: { yaw: -35, pitch: 24 },
  still: 0.45,
})

// The chin stays in: the head leans less than the chest.
export const scene = withHead(
  {
    ...lifted,
    body: (t) => {
      const body = lifted.body(t)
      // Seen from the side of the feet, the whole body is in front of the bench.
      const gear = body.gear?.map((item) =>
        item.name === 'barbell' ? item : { ...item, name: 'bench', back: 3 },
      )
      return { ...body, gear }
    },
  },
  ({ neck, chest, face }) => {
    const lean = Math.acos(Math.max(-1, Math.min(1, chest.u[2]))) / RAD
    const up = frameOf({ yaw: 180, pitch: -lean + 22 * (lean / 90) }).u
    return add(add(neck, up, 0.205), face.f, 0.012)
  },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'barbell' },
    { hand: 'R', what: 'barbell' },
  ],
  // At the bottom the bar lies in the fold between the belly and the thighs.
  touching: [
    { parts: ['thighL', 'barbell'], upTo: 5 },
    { parts: ['thighR', 'barbell'], upTo: 5 },
  ],
}
