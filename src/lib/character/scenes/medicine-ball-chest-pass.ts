import { BALL } from '../body'
import type { SceneChecks } from '../checks/types'
import { squat, stance } from '../poses'
import { authored } from '../scene'
import { flow, FPS, frames, targetWall, thrown, type Stops } from '../throws'

// A fast throw straight ahead, a catch that gives way in the elbows, and a calm moment to set up again.
const PERIOD = 3
const [THROW, HIT, CATCH] = [17, 20, 26].map((frame) => frame / FPS) as [number, number, number]
const WALL = -1.7

const STANCE = stance({ width: 0.34, toesOut: 8 })
const track = (stops: Stops) => flow(stops, PERIOD)
/** 0 with the ball at the chest, 1 with long arms. */
const reach = track([
  [0.4, 0],
  [0.51, 0.12],
  [0.61, 0.53],
  [THROW, 0.99],
  [0.79, 1],
  [CATCH - 0.03, 0.66],
  [1.24, 0.3],
  [1.5, 0],
])
/** The knees give a little before the throw and at the catch. */
const height = track([
  [0.05, 0.865],
  [0.4, 0.835],
  [THROW, 0.87],
  [CATCH, 0.865],
  [1.4, 0.84],
  [2, 0.865],
])
const lean = track([
  [0.05, 5],
  [0.4, 6],
  [THROW, 11],
  [0.8, 11],
  [1.4, 6],
  [2, 5],
])

const movement = {
  handsOnChest: true,
  holdsBall: true,
  keys: frames(PERIOD, (s) => {
    const [out, now] = [reach(s), lean(s)]
    const [forward, high] = [0.215 + 0.317 * out, -0.15 + 0.07 * out]
    return {
      ...squat({ on: STANCE, height: height(s), lean: now, over: [0.045, 0] }),
      face: { pitch: 4 },
      hands: { L: [forward, 0.12, high], R: [forward, -0.12, high] },
      elbows: { L: [0.4, -0.75, -0.6], R: [0.4, 0.75, -0.6] },
    }
  }),
  gear: () => targetWall(WALL, 1.95),
}

export const scene = thrown(
  authored(movement, { camera: { yaw: -16, pitch: 6 }, still: 0.24, reps: 1 }),
  PERIOD,
  [
    { s: THROW, at: 'hands' },
    { s: HIT, at: [WALL + BALL, 0, 1.22] },
    { s: CATCH, at: 'hands' },
  ],
)

const HELD = { from: CATCH / PERIOD, to: THROW / PERIOD }
export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'ball', ...HELD },
    { hand: 'R', what: 'ball', ...HELD },
  ],
  quick: 15,
  accepted: [
    {
      rule: 'jump',
      parts: ['ball'],
      upTo: 56,
      why: 'The ball flies fast and bounces off the wall.',
    },
  ],
}
