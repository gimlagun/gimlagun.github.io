import { RAD, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { BAR_LOW, handsAt, holding, liftedBar, pulling, soft, timeline, under } from '../cleans'
import { sides, stance, type Pose } from '../poses'
import { authored } from '../scene'

// Hands very wide: the bar reaches the hips on straight arms and is caught overhead in a full squat.
const FRAMES = 156
const GRIP = 0.45
const HIGH = 0.4578
const on = stance({ width: 0.32, toesOut: 14 })
const pull = pulling({
  on,
  hand: { x: -0.115, out: GRIP, low: BAR_LOW },
  lean: 64,
  shoulders: -0.13,
})

/** In the air: the bar at this place, and where the elbows point: back, out and up. With the hands so
 * wide they go up first and then behind the bar. */
const flying = (
  body: Parameters<typeof under>[1],
  [x, z]: [number, number],
  [back, out, up]: V3 = [0.4, 1, 0.3],
): Pose => ({
  ...under(on, { over: [0.05, 0], ...body }),
  hands: sides((side) => [x, side * GRIP, z]),
  elbows: sides((side) => [back, side * out, up]),
})
/** Straight above the neck, whatever the lean. */
const overhead = (lower: number): Pose => {
  const lean = 48 * lower
  const stand = under(on, { lower, lean, over: [0.02, 0] })
  const hands = handsAt(stand, [-HIGH * Math.sin(lean * RAD), GRIP, HIGH * Math.cos(lean * RAD)])
  return { ...stand, hands, elbows: sides((side) => [0.6, side, 0]) }
}
const CATCH = 0.49

const camera = { yaw: 42, pitch: 8 }
export const scene = holding(
  authored(
    {
      grips: true,
      onBall: ['L', 'R'],
      keys: timeline(FRAMES, [
        [0, 6, () => pull(1)],
        // Slowly off the floor, and as fast as possible from the knees.
        [8, 30, (u) => pull(1 - 0.5 * (0.35 * u + 0.65 * u * u))],
        [33, 33, () => pull(0.2)],
        [36, 36, () => flying({ heel: 26, lean: -4, over: [0.09, 0] }, [-0.13, 0.98])],
        [39, 39, () => flying({ heel: 16, lower: 0.05 }, [-0.17, 1.22], [0.5, 1, 0.8])],
        [42, 42, () => flying({ lower: 0.18, lean: 7 }, [-0.18, 1.4], [1, 0.8, 0.3])],
        // Under the bar with straight arms, a short stop and up.
        [46, 46, () => overhead(0.38)],
        [48, 48, () => overhead(0.45)],
        [51, 58, (u) => overhead(0.48 + (CATCH - 0.48) * soft(u))],
        [60, 86, (u) => overhead(CATCH * (1 - soft(u)))],
        [102, 102, () => overhead(0)],
        // Back down close to the body.
        [107, 107, () => flying({ lower: 0.01 }, [-0.18, 1.58], [1, 0.8, 0.2])],
        [112, 112, () => flying({ lower: 0.03 }, [-0.19, 1.25], [0.7, 1, 0.6])],
        [117, 117, () => flying({ lower: 0.05, lean: 3 }, [-0.17, 1.02])],
        [122, 150, (u) => pull(0.12 + 0.88 * soft(u))],
      ]),
    },
    { camera, still: 0.35, reps: 1 },
  ),
  (body) => liftedBar(camera, body),
)

export const checks: SceneChecks = {
  planted: [
    { point: 'ballL' },
    { point: 'ballR' },
    { point: 'footL', from: 0.29, to: 0.2 },
    { point: 'footR', from: 0.29, to: 0.2 },
  ],
  holds: [
    { hand: 'L', what: 'barbell' },
    { hand: 'R', what: 'barbell' },
  ],
  quick: 16,
}
