import { add, lerp, unit, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { along, type Reach } from '../overhead'
import { atSides, squat, stance } from '../poses'
import { authored } from '../scene'

// Tall, with the chin level. The palm goes to the forehead, to the side of the head and to its back. Head and hand
// press against each other in each place, so that nothing moves until the hand travels on.
const stand = { ...squat({ on: stance({ width: 0.24, toesOut: 8 }) }), ...atSides(0, 0.23) }

/** Where the hand is: 0 on the forehead, 1 on the side and 2 on the back of the head. */
const place = (t: number) =>
  ease(
    [
      [0, 0],
      [0.23, 0],
      [0.32, 1],
      [0.54, 1],
      [0.63, 2],
      [0.85, 2],
      [1, 0],
    ],
    t,
  )
const PATH: [number, Reach][] = [
  [0, [0.13, 0.04, 0.2]],
  [0.5, [0.13, 0.17, 0.25]],
  [1, [0.005, 0.142, 0.19]],
  [1.5, [-0.1, 0.18, 0.2]],
  [2, [-0.125, 0.07, 0.17]],
]
/** Where the fingers and the elbow point in those places. */
const FINGERS: V3[] = [
  [0.1, 0.4, 1],
  [0, 0.12, 1],
  [0.1, 1, 0.1],
]
const ELBOWS: V3[] = [
  [-0.5, -1, -0.5],
  [-0.3, -1, -0.4],
  [0, -1, 0.1],
]
const between = (ways: V3[], at: number) => {
  const from = Math.min(1, Math.floor(at))
  return unit(lerp(ways[from] as V3, ways[from + 1] as V3, at - from))
}

const pressed = authored(
  {
    handsOnChest: true,
    keys: dense(96, (t) => {
      const at = place(t)
      const elbows = stand.elbows as Record<'L' | 'R', V3>
      return {
        ...stand,
        hands: { L: [...along(PATH, at)], R: stand.hands.R },
        elbows: { L: between(ELBOWS, at), R: elbows.R },
      }
    }),
  },
  { camera: { yaw: 22, pitch: 6 }, still: 0.1 },
)
export const scene = {
  ...pressed,
  body: (t: number) => {
    const body = pressed.body(t)
    const { L } = body.arms
    const tip = add(L.end, between(FINGERS, place(t)), 0.09)
    return { ...body, arms: { ...body.arms, L: { ...L, tip } } }
  },
}

export const checks: SceneChecks = {
  planted: [
    { point: 'footL' },
    { point: 'footR' },
    { point: 'handL', on: 'head', from: 0.01, to: 0.22 },
    { point: 'handL', on: 'head', from: 0.33, to: 0.53 },
    { point: 'handL', on: 'head', from: 0.64, to: 0.84 },
  ],
  holds: [],
  touching: [{ parts: ['handL', 'head'], upTo: 2.5 }],
}
