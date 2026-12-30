import type { SceneChecks } from '../checks/types'
import type { Key } from '../perform'
import { leaning, rolling, squat, stance, swung } from '../poses'
import { authored } from '../scene'

// Every landing stops: the figure stands, squats and jumps at once, holds the landing and stands up again.
// In the air it rises and falls as a thrown thing does, for the time that the height takes.
const FRAMES = 96
const at = (frame: number) => frame / FRAMES
const STANCE = stance({ width: 0.36, toesOut: 14 })
const RISE = 0.3
const [LEAVE, LAND] = [at(30), at(42)]
const [SINKS, HELD, RISES] = [at(18), at(54), at(66)]
type Moment = { t: number; height?: number; lean: number; heel?: number; arms: number; up?: number }
const drive: Moment[] = [
  { t: 0, lean: 0, arms: 0 },
  { t: at(4), lean: 0, arms: 0 },
  { t: at(11), height: 0.66, lean: 21, arms: -25 },
  { t: SINKS, height: 0.42, lean: 34, arms: -40 },
  { t: at(18.6), height: 0.42, lean: 34, arms: -40 },
  { t: at(22.8), height: 0.53, lean: 29, arms: 5 },
  { t: at(26.7), height: 0.78, lean: 15, heel: 9, arms: 50 },
  { t: at(28.4), height: 0.87, lean: 10, heel: 17, arms: 68 },
]
// A key for every frame of the flight, so that it slows down and falls evenly.
const air = Array.from({ length: 13 }, (_, frame): Moment => {
  const u = frame / 12
  const up = 4 * u * (1 - u)
  return {
    t: LEAVE + (LAND - LEAVE) * u,
    height: u === 1 ? 0.93 : undefined,
    lean: 6 + 3 * u,
    heel: 44 - 14 * u,
    arms: 85 + 25 * up - 5 * u,
    up: RISE * up,
  }
})
const landing: Moment[] = [
  { t: at(45), height: 0.76, lean: 16, heel: 4, arms: 68 },
  { t: at(49), height: 0.6, lean: 26, arms: 54 },
  { t: HELD, height: 0.54, lean: 30, arms: 48 },
  { t: RISES, height: 0.54, lean: 30, arms: 48 },
  { t: at(75), height: 0.74, lean: 17, arms: 24 },
  { t: at(84), lean: 0, arms: 0 },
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
  { camera: { yaw: 35, pitch: 9 }, still: at(36), reps: 1 },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'ballL', from: LAND, to: LEAVE },
    { point: 'ballR', from: LAND, to: LEAVE },
    { point: 'footL', from: at(49), to: SINKS },
    { point: 'footR', from: at(49), to: SINKS },
  ],
  holds: [],
  quick: 22,
}
