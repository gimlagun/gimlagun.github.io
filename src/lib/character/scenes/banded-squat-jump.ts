import { add, lerp, type Body, type Gear, type Side, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dumbbell } from '../equipment/weights'
import type { Key } from '../perform'
import { leaning, onBar, rolling, squat, stance } from '../poses'
import { authored } from '../scene'

// The hands hold the bands at the chest, so the arms do not swing. The bands keep the jump low, and the
// figure stands still between jumps.
const STANCE = stance({ width: 0.34, toesOut: 12 })
const RISE = 0.17
const [LEAVE, LAND] = [0.36, 0.484]
type Moment = { t: number; height?: number; lean: number; heel?: number; up?: number }
const moments: Moment[] = [
  { t: 0, lean: 0 },
  { t: 0.08, lean: 0 },
  { t: 0.17, height: 0.8, lean: 12 },
  { t: 0.235, height: 0.68, lean: 20 },
  { t: 0.25, height: 0.68, lean: 20 },
  { t: 0.31, height: 0.83, lean: 11, heel: 8 },
  { t: 0.336, height: 0.91, lean: 7, heel: 23 },
  ...[0, 0.2, 0.4, 0.6, 0.8, 1].map((u): Moment => ({
    t: LEAVE + (LAND - LEAVE) * u,
    height: u === 1 ? 0.89 : undefined,
    lean: 4 + 5 * u,
    heel: 42 - 14 * u,
    up: RISE * 4 * u * (1 - u),
  })),
  { t: 0.525, height: 0.78, lean: 15, heel: 4 },
  { t: 0.585, height: 0.7, lean: 19 },
  { t: 0.65, height: 0.68, lean: 20 },
  { t: 0.76, height: 0.8, lean: 12 },
  { t: 0.88, lean: 0 },
]
const key = ({ t, height, lean, heel = 0, up = 0 }: Moment): Key => {
  const foot = (k: Side) => {
    const { ball, toward } = STANCE[k]
    return rolling({ ball: [ball[0], ball[1], up], toward }, heel)
  }
  return {
    t,
    ...squat({ on: { L: foot('L'), R: foot('R') }, height, lean, over: [0.045, 0] }),
    face: { pitch: lean * 0.4 },
    ...leaning(onBar(0.16, -0.13, 0.3, [-0.1, 0.7, -1]), lean),
  }
}

/** The bands cross: from the dumbbell on one side, in front of the body, to the fist and over the
 * shoulder of the other side, then across the back and round the hip to the dumbbell again. */
const WEIGHT = { x: -0.36, out: 0.48, z: 0.066 }
function strand({ arms, legs }: Pick<Body, 'arms' | 'legs'>, k: Side): Gear[] {
  const out = k === 'L' ? -1 : 1
  const at: V3 = [WEIGHT.x, -out * WEIGHT.out, WEIGHT.z]
  const { root, end, tip } = arms[k]
  const hand = lerp(end, tip, 0.35)
  const over = add(root, [0, -out * 0.045, 0.062])
  const front = add(over, [-0.06, 0, -0.03])
  const behind = add(over, [0.13, 0, -0.06])
  const hip = add(legs[k === 'L' ? 'R' : 'L'].root, [0.1, -out * 0.13, 0.03])
  const band = (points: V3[], back: number): Gear => ({
    kind: 'band',
    points,
    r: 0.011,
    back,
    name: 'band',
  })
  return [
    band([at, hand], -0.3),
    band([hand, front, over], -0.2),
    band([over, behind], 0),
    band([behind, hip], 0.3),
    band([hip, at], k === 'L' ? 0.3 : -0.1),
    ...dumbbell(at, [1, 0, 0], true).map((item) => ({ ...item, name: `weight${k}` })),
  ]
}

export const scene = authored(
  {
    handsOnChest: true,
    grips: true,
    onBall: ['L', 'R'],
    keys: moments.map(key),
    gear: (body) => [...strand(body, 'L'), ...strand(body, 'R')],
  },
  { camera: { yaw: 35, pitch: 9 }, still: 0.42, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'ballL', from: LAND, to: LEAVE },
    { point: 'ballR', from: LAND, to: LEAVE },
    { point: 'footL', from: 0.585, to: 0.25 },
    { point: 'footR', from: 0.585, to: 0.25 },
  ],
  holds: [
    { hand: 'L', what: 'band' },
    { hand: 'R', what: 'band' },
  ],
  quick: 20,
}
