import { BALL, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { rolling, squat, stance } from '../poses'
import { authored } from '../scene'
import { flow, FPS, frames, thrown, type Stops } from '../throws'

// Tall on the toes, then the whole body folds behind the throw. The ball bounces little, and the figure
// squats down to it with a flat back.
const PERIOD = 3.75
const [THROW, HIT, REST] = [12, 14, 24].map((frame) => frame / FPS) as [number, number, number]
const [GRAB, LIFT] = [1.55, 1.75]
const SPOT = -0.35

const STANCE = stance({ width: 0.38, toesOut: 20 })
const track = (stops: Stops) => flow(stops, PERIOD)
const height = track([
  [0.2, 0.955],
  [0.34, 0.92],
  [0.5, 0.75],
  [0.66, 0.62],
  [0.9, 0.6],
  [GRAB, 0.425],
  [LIFT, 0.425],
  [2.1, 0.62],
  [2.5, 0.88],
  [2.75, 0.902],
  [3.0, 0.905],
  [3.4, 0.955],
])
const lean = track([
  [0.2, -3],
  [0.34, 8],
  [0.5, 40],
  [0.66, 52],
  [0.9, 50],
  [GRAB, 60],
  [LIFT, 60],
  [2.1, 40],
  [2.5, 8],
  [2.75, 2],
  [3.4, -3],
])
const heel = track([
  [0.22, 26],
  [0.42, 0],
  [2.95, 0],
  [3.4, 26],
])
// The hands in space: over the head, a big arc in front, and down to the ball.
const x = track([
  [0.22, -0.02],
  [0.34, -0.34],
  [0.42, -0.58],
  [THROW, -0.5],
  [0.62, -0.38],
  [0.9, -0.34],
  [GRAB, SPOT],
  [LIFT, SPOT],
  [2.1, -0.36],
  [2.6, -0.3],
  [2.85, -0.3],
  [3.4, -0.02],
])
const z = track([
  [0.22, 1.94],
  [0.34, 1.78],
  [0.42, 1.4],
  [THROW, 0.82],
  [0.62, 0.5],
  [0.9, 0.48],
  [GRAB, 0.16],
  [LIFT, 0.16],
  [2.1, 0.55],
  [2.6, 1.15],
  [2.85, 1.4],
  [3.4, 1.94],
])

const movement = {
  holdsBall: true,
  onBall: ['L' as const, 'R' as const],
  keys: frames(PERIOD, (s) => {
    const now = lean(s)
    const hand = (side: number): V3 => [x(s), side * 0.12, z(s)]
    const up = Math.max(0, Math.min(1, (z(s) - 0.9) / 0.8))
    return {
      ...squat({
        on: { L: rolling(STANCE.L, heel(s)), R: rolling(STANCE.R, heel(s)) },
        height: height(s),
        lean: now,
        pelvis: now * 0.94,
        over: [0.045 - 0.0016 * Math.max(0, now), 0],
      }),
      face: { pitch: now * 0.65 },
      hands: { L: hand(-1), R: hand(1) },
      elbows: { L: [0.6 - 1.1 * up, -0.7, -0.4], R: [0.6 - 1.1 * up, 0.7, -0.4] },
    }
  }),
}

const onFloor: V3 = [SPOT, 0, BALL]
export const scene = thrown(
  authored(movement, { camera: { yaw: 35, pitch: 9 }, still: 0.02, reps: 1, start: 0.75 }),
  PERIOD,
  [
    { s: THROW, at: 'hands' },
    { s: HIT, at: onFloor },
    // About 10 cm up, and then hardly any more.
    { s: HIT + 7 / FPS, at: onFloor },
    { s: REST, at: onFloor, lies: true },
    { s: GRAB, at: 'hands' },
  ],
)

const HELD = { from: GRAB / PERIOD, to: THROW / PERIOD }
export const checks: SceneChecks = {
  planted: [
    { point: 'ballL' },
    { point: 'ballR' },
    { point: 'footL', from: 0.42 / PERIOD, to: 2.95 / PERIOD },
    { point: 'footR', from: 0.42 / PERIOD, to: 2.95 / PERIOD },
  ],
  holds: [
    { hand: 'L', what: 'ball', ...HELD },
    { hand: 'R', what: 'ball', ...HELD },
  ],
  quick: 32,
  accepted: [
    {
      rule: 'jump',
      parts: ['ball'],
      upTo: 45,
      why: 'The ball is thrown hard and stops on the floor.',
    },
  ],
}
