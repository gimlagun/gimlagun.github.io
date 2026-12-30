import type { V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import {
  BAR_LOW,
  elbowsRound,
  handsAt,
  holding,
  liftedBar,
  pulling,
  RACK,
  soft,
  timeline,
  under,
} from '../cleans'
import { ease } from '../keys'
import type { Reach } from '../overhead'
import { sides, stance, type Pose } from '../poses'
import { authored } from '../scene'

const FRAMES = 144
const GRIP = 0.27
const on = stance({ width: 0.28, toesOut: 12 })
const pull = pulling({
  on,
  hand: { x: -0.115, out: GRIP, low: BAR_LOW },
  lean: 66,
  shoulders: -0.14,
})

/** In the air: the bar at this place, and the elbows so far round. */
const flying = (body: Parameters<typeof under>[1], [x, z]: [number, number], round = 0): Pose => {
  const stand = under(on, { over: [0.05, 0], ...body })
  const hands = sides((side): V3 => [x, side * GRIP, z])
  return { ...stand, hands, elbows: elbowsRound(stand, hands, round) }
}
/** The bar on the front of the shoulders, elbows high in front of it. `round` is less while they still
 * swing there from the sides. */
const racked = (lower: number, reach: Reach = [0.1, GRIP - 0.01, 0.1], round = -110): Pose => {
  const stand = under(on, { lower, lean: 40 * lower, over: RACK })
  const hands = handsAt(stand, reach)
  return { ...stand, hands, elbows: elbowsRound(stand, hands, round) }
}
/** Thighs above level: the text only bends the knees, while the snatch goes into a squat. */
const CATCH = 0.32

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
        [36, 36, () => flying({ heel: 26, lean: -4, over: [0.09, 0] }, [-0.13, 0.91])],
        [39, 39, () => flying({ heel: 16, lower: 0.05 }, [-0.16, 1.09], 10)],
        [42, 42, () => flying({ lower: 0.17, lean: 6 }, [-0.17, 1.18], -11)],
        // Under the bar, a short stop and up.
        [45, 45, () => racked(0.25, [0.13, GRIP, 0.04], -54)],
        [47, 47, () => racked(0.29, [0.11, GRIP, 0.08], -82)],
        [51, 55, (u) => racked(0.31 + (CATCH - 0.31) * soft(u))],
        [57, 78, (u) => racked(CATCH * (1 - soft(u)))],
        [92, 92, () => racked(0)],
        // Back down: to the thighs, and to the floor the way it came.
        [95, 95, () => racked(0.005, [0.11, GRIP, 0.08], -86)],
        [98, 98, () => racked(0.015, [0.13, GRIP, 0.03], -54)],
        [102, 102, () => flying({ lower: 0.03 }, [-0.18, 1.2], -20)],
        [106, 106, () => flying({ lower: 0.05, lean: 3 }, [-0.17, 1.01], -5)],
        [111, 138, (u) => pull(0.12 + 0.88 * soft(u))],
      ]),
    },
    { camera, still: 0.35, reps: 1 },
  ),
  (body, t) =>
    liftedBar(
      camera,
      body,
      ease(
        [
          [41 / FRAMES, 0],
          [47 / FRAMES, 1],
          [92 / FRAMES, 1],
          [98 / FRAMES, 0],
        ],
        t,
      ),
    ),
)

export const checks: SceneChecks = {
  planted: [
    { point: 'ballL' },
    { point: 'ballR' },
    { point: 'footL', from: 0.31, to: 0.21 },
    { point: 'footR', from: 0.31, to: 0.21 },
  ],
  holds: [
    { hand: 'L', what: 'barbell' },
    { hand: 'R', what: 'barbell' },
  ],
  quick: 16,
}
