import type { SceneChecks } from '../checks/types'
import type { Key } from '../perform'
import { leaning, rolling, squat, stance, swung } from '../poses'
import { authored } from '../scene'

// Tall on the toes with the arms up, down in a third of a second and still for two seconds. The balls
// of the feet never leave the floor.
const FRAMES = 120
const at = (frame: number) => frame / FRAMES
const STANCE = stance({ width: 0.34, toesOut: 10 })
const [TALL, DROP, LAND, HELD] = [24, 32, 41, 90]
type Moment = {
  f: number
  height?: number
  lean: number
  heel?: number
  arms: number
  reach?: number
}
const moments: Moment[] = [
  { f: 0, lean: 0, arms: 0 },
  { f: 4, lean: 0, arms: 0 },
  { f: 14, lean: 0, heel: 14, arms: 95 },
  { f: TALL, lean: 0, heel: 32, arms: 168 },
  { f: DROP, lean: 0, heel: 32, arms: 168 },
  { f: 35, height: 0.87, lean: 8, heel: 20, arms: 122, reach: 0.42 },
  { f: 38, height: 0.72, lean: 20, heel: 6, arms: 64, reach: 0.38 },
  { f: LAND, height: 0.63, lean: 28, arms: 8, reach: 0.42 },
  { f: 45, height: 0.6, lean: 30, arms: -34 },
  { f: HELD, height: 0.6, lean: 30, arms: -34 },
  { f: 108, lean: 0, arms: 0 },
]
const key = ({ f, height, lean, heel = 0, arms, reach = 0.48 }: Moment): Key => ({
  t: at(f),
  ...squat({
    on: { L: rolling(STANCE.L, heel), R: rolling(STANCE.R, heel) },
    height,
    lean,
    over: [0.045 - 0.001 * lean, 0],
  }),
  face: { pitch: lean * 0.4 },
  ...leaning(swung(arms, { reach, out: 0.27 }), lean),
})

export const scene = authored(
  { handsOnChest: true, onBall: ['L', 'R'], keys: moments.map(key) },
  { camera: { yaw: 35, pitch: 9 }, still: at(60), reps: 1 },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'ballL' },
    { point: 'ballR' },
    { point: 'footL', from: at(LAND), to: at(4) },
    { point: 'footR', from: at(LAND), to: at(4) },
  ],
  holds: [],
  quick: 28,
}
