import { BALL, type Gear } from '../body'
import type { SceneChecks } from '../checks/types'
import { rolling, squat, stance } from '../poses'
import { authored } from '../scene'
import { flow, FPS, frames, thrown, type Stops } from '../throws'

// The loop starts at the bottom of the squat. The legs throw the ball to the mark, and the catch goes
// straight down into the next squat.
const PERIOD = 2.5
const [THROW, HIT, CATCH] = [13, 22, 31].map((frame) => frame / FPS) as [number, number, number]
const WALL = -0.8
const MARK = 2.6

const STANCE = stance({ width: 0.36, toesOut: 14 })
const track = (stops: Stops) => flow(stops, PERIOD)
const height = track([
  [0.04, 0.39],
  [0.12, 0.4],
  [0.28, 0.56],
  [0.44, 0.84],
  [THROW, 0.955],
  [0.72, 0.915],
  [0.85, 0.907],
  [CATCH - 0.05, 0.905],
  [1.5, 0.8],
  [1.9, 0.53],
  [2.3, 0.4],
])
const lean = track([
  [0.1, 22],
  [0.3, 19],
  [0.5, 4],
  [0.62, 0],
  [CATCH, 1],
  [1.6, 11],
  [2.3, 22],
])
const heel = track([
  [0.36, 0],
  [THROW, 28],
  [0.64, 26],
  [0.85, 0],
])
/** 0 with the ball at the chest, 1 with long arms. */
const reach = track([
  [0.24, 0],
  [0.41, 0.46],
  [THROW, 1],
  [0.65, 1],
  [1, 0.86],
  [CATCH - 0.06, 0.86],
  [1.45, 0.42],
  [1.7, 0],
])

const movement = {
  handsOnChest: true,
  holdsBall: true,
  onBall: ['L' as const, 'R' as const],
  keys: frames(PERIOD, (s) => {
    const up = reach(s)
    const [forward, high] = [0.25 - 0.09 * up + 0.08 * up * (1 - up), -0.03 + 0.558 * up]
    const now = lean(s)
    return {
      ...squat({
        on: { L: rolling(STANCE.L, heel(s)), R: rolling(STANCE.R, heel(s)) },
        height: height(s),
        lean: now,
        over: [0.045 + 0.002 * now, 0],
      }),
      // The eyes stay on the ball.
      face: { pitch: -8 - 14 * up },
      hands: { L: [forward, 0.12, high], R: [forward, -0.12, high] },
      elbows: { L: [-0.1, -0.45, -1], R: [-0.1, 0.45, -1] },
    }
  }),
  gear: (): Gear[] => [
    {
      kind: 'box',
      min: [WALL - 0.02, -0.17, MARK - 0.03],
      max: [WALL, 0.17, MARK + 0.03],
      name: 'mark',
    },
  ],
}

export const scene = thrown(
  authored(movement, { camera: { yaw: 8, pitch: 6 }, still: 0.22, wall: WALL }),
  PERIOD,
  [
    { s: THROW, at: 'hands' },
    { s: HIT, at: [WALL + BALL, 0, MARK] },
    { s: CATCH, at: 'hands' },
  ],
)

const HELD = { from: CATCH / PERIOD, to: THROW / PERIOD }
export const checks: SceneChecks = {
  planted: [
    { point: 'ballL' },
    { point: 'ballR' },
    { point: 'footL', from: 0.85 / PERIOD, to: 0.36 / PERIOD },
    { point: 'footR', from: 0.85 / PERIOD, to: 0.36 / PERIOD },
  ],
  holds: [
    { hand: 'L', what: 'ball', ...HELD },
    { hand: 'R', what: 'ball', ...HELD },
  ],
  touching: [
    { parts: ['handL', 'ball'], upTo: 4 },
    { parts: ['handR', 'ball'], upTo: 4 },
  ],
  quick: 26,
}
