import type { SceneChecks } from '../checks/types'
import type { Key } from '../perform'
import { leaning, rolling, squat, stance, swung } from '../poses'
import { authored } from '../scene'

// The loop starts at the bottom. In the air the figure rises and falls as a thrown thing does, for the
// time that the height takes, and the landing sinks straight into the next squat.
const STANCE = stance({ width: 0.36, toesOut: 14 })
const RISE = 0.3
const [LEAVE, LAND] = [0.24, 0.44]
type Moment = { t: number; height?: number; lean: number; heel?: number; arms: number; up?: number }
const drive: Moment[] = [
  { t: 0, height: 0.42, lean: 34, arms: -40 },
  { t: 0.05, height: 0.42, lean: 34, arms: -40 },
  { t: 0.12, height: 0.53, lean: 29, arms: 5 },
  { t: 0.185, height: 0.78, lean: 15, heel: 9, arms: 50 },
]
const air = [0, 0.2, 0.4, 0.6, 0.8, 1].map((u): Moment => {
  const up = 4 * u * (1 - u)
  return {
    t: LEAVE + (LAND - LEAVE) * u,
    height: u === 1 ? 0.9 : undefined,
    lean: 6 + 3 * u,
    heel: 44 - 14 * u,
    arms: 85 + 25 * up - 5 * u,
    up: RISE * up,
  }
})
const landing: Moment[] = [
  { t: 0.49, height: 0.76, lean: 16, heel: 4, arms: 60 },
  { t: 0.56, height: 0.6, lean: 25, arms: 30 },
  { t: 0.67, height: 0.47, lean: 32, arms: -10 },
  { t: 0.82, height: 0.42, lean: 34, arms: -40 },
]
// The arms swing behind the body at the bottom, so there the chest comes further over the feet.
const key = ({ t, height, lean, heel = 0, arms, up = 0 }: Moment): Key => {
  const foot = (k: 'L' | 'R') => {
    const { ball, toward } = STANCE[k]
    return rolling({ ball: [ball[0], ball[1], up], toward }, heel)
  }
  return {
    t,
    ...squat({
      on: { L: foot('L'), R: foot('R') },
      height,
      lean,
      over: [0.045 - 0.0025 * lean, 0],
    }),
    face: { pitch: lean * 0.4 },
    ...leaning(swung(arms, { reach: 0.44, out: 0.29 }), lean),
  }
}
const keys = [...drive, ...air, ...landing].map(key)

export const scene = authored(
  {
    handsOnChest: true,
    onBall: ['L', 'R'],
    keys,
  },
  { camera: { yaw: 35, pitch: 9 }, still: 0.34 },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'ballL', from: LAND, to: LEAVE },
    { point: 'ballR', from: LAND, to: LEAVE },
    { point: 'footL', from: 0.56, to: 0.12 },
    { point: 'footR', from: 0.56, to: 0.12 },
  ],
  holds: [],
  quick: 20,
}
