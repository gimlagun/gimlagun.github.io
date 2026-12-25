import type { SceneChecks } from '../checks/types'
import type { V3 } from '../body'
import { SPRINT, strider } from '../gait'
import type { Key } from '../perform'
import { bothSides, feet, onToes, type Foot } from '../poses'
import { authored } from '../scene'

// Half of the loop runs to the left: three strides, a short braking step, the outside foot side-on on
// the line with the hips low, and out again. The second half is the same the other way round, so the
// next turn is on the other leg. The picture goes along with the runner and stands still at the line.
const HALF = 36
const STRIDE = 14
const BRAKE = 14
const LINE = 25
const LEAVE = 28

const run = strider(SPRINT)
const running: Key[] = Array.from({ length: 2 * BRAKE }, (_, i) => ({
  t: i / 2 / (2 * HALF),
  ...run(0.5 + i / 2 / STRIDE),
}))

const speed = SPRINT.stride / STRIDE
/** How far the floor has gone by, to the right while braking and to the left on the way out. */
const floor = (frame: number) => {
  const braking = Math.min(frame, LINE) - BRAKE
  const leaving = Math.max(0, frame - LEAVE)
  return (
    speed * (braking - braking ** 2 / (2 * (LINE - BRAKE)) - leaving ** 2 / (2 * (HALF - LEAVE)))
  )
}

/** A foot on its ball. `x` is where the ball is when the picture stands still, if it is `down`. */
type Step = { x: number; y: number; toward: number; heel: number; z?: number }
const down = (frame: number, { x, y, toward, heel }: Step): Foot =>
  onToes({ ball: [x + floor(frame) - floor(LINE), y, 0], toward }, heel)
const up = ({ x, y, z = 0, toward, heel }: Step): Foot => onToes({ ball: [x, y, z], toward }, heel)

type Moment = {
  frame: number
  hip: V3
  yaw: number
  /** The chest turns ahead of the pelvis by this much. */
  ahead?: number
  lean: number
  look: number
  L: Foot
  R: Foot
  hands: Key['hands']
}
const RIGHT = { x: 0.587, y: 0.06, toward: -3 }
const LEFT = { x: -0.2, y: -0.07 }
const PLANT = { x: -0.5, y: 0.04 }
/** The left foot still swings as in the sprint. */
const stillRunning = run(0.5 + 16 / STRIDE)
const swinging: Foot = {
  at: stillRunning.feet.L,
  toes: stillRunning.toes.L,
  instep: (stillRunning.instep as Record<'L' | 'R', V3>).L,
  heel: 0,
  ankle: stillRunning.feet.L,
}
const turn: Moment[] = [
  {
    frame: 16,
    hip: [0, 0, 0.83],
    yaw: 0,
    lean: 9,
    look: 0,
    L: swinging,
    R: down(16, { ...RIGHT, heel: 14 }),
    hands: { L: [0.02, 0.24, -0.34], R: [0.12, -0.24, -0.33] },
  },
  {
    frame: 18,
    hip: [0.02, 0, 0.81],
    yaw: 8,
    lean: 2,
    look: 5,
    L: up({ x: -0.32, y: -0.06, z: 0.12, toward: 6, heel: 4 }),
    R: up({ x: 0.26, y: 0.07, z: 0.04, toward: -2, heel: 58 }),
    hands: { L: [-0.08, 0.3, -0.34], R: [0.26, -0.2, -0.24] },
  },
  {
    frame: 20,
    hip: [0.03, 0.01, 0.78],
    yaw: 16,
    lean: 3,
    look: 15,
    L: down(20, { ...LEFT, toward: 14, heel: 0 }),
    R: up({ x: 0.1, y: 0.1, z: 0.13, toward: 16, heel: 50 }),
    hands: { L: [-0.06, 0.32, -0.34], R: [0.27, -0.2, -0.24] },
  },
  {
    frame: 21.75,
    hip: [0.04, 0.03, 0.72],
    yaw: 42,
    lean: 14,
    look: 45,
    L: down(21.75, { ...LEFT, toward: 26, heel: 8 }),
    R: up({ x: -0.24, y: 0.14, z: 0.11, toward: 50, heel: 22 }),
    hands: { L: [0.06, 0.34, -0.34], R: [0.26, -0.24, -0.28] },
  },
  {
    frame: 23.5,
    hip: [0.03, 0.06, 0.63],
    yaw: 66,
    lean: 27,
    look: 84,
    L: down(23.5, { ...LEFT, toward: 55, heel: 14 }),
    R: down(23.5, { ...PLANT, toward: 74, heel: 0 }),
    hands: { L: [0.2, 0.3, -0.36], R: [0.28, -0.28, -0.3] },
  },
  {
    frame: 25.5,
    hip: [-0.03, 0.09, 0.56],
    yaw: 92,
    lean: 36,
    look: 125,
    L: down(25, { ...LEFT, toward: 100, heel: 16 }),
    R: down(25, { ...PLANT, toward: 78, heel: 0 }),
    hands: { L: [0.26, 0.24, -0.34], R: [0.33, -0.27, -0.33] },
  },
  {
    frame: 28,
    hip: [-0.03, 0.07, 0.6],
    yaw: 122,
    ahead: 8,
    lean: 36,
    look: 160,
    L: down(28, { ...LEFT, toward: 125, heel: 34 }),
    R: down(28, { ...PLANT, toward: 82, heel: 8 }),
    hands: { L: [0.1, 0.32, -0.36], R: [0.33, -0.22, -0.24] },
  },
  {
    frame: 30.5,
    hip: [0, 0.03, 0.72],
    yaw: 152,
    ahead: 5,
    lean: 30,
    look: 176,
    L: up({ x: 0.08, y: 0.05, z: 0.18, toward: 155, heel: 32 }),
    R: down(30.5, { ...PLANT, toward: 92, heel: 30 }),
    hands: { L: [-0.12, 0.3, -0.3], R: [0.3, -0.16, -0.16] },
  },
  {
    frame: 33,
    hip: [0.01, 0, 0.83],
    yaw: 172,
    lean: 21,
    look: 180,
    L: up({ x: 0.36, y: 0.06, z: 0.23, toward: 176, heel: 6 }),
    R: up({ x: -0.62, y: -0.04, z: 0.09, toward: 140, heel: 68 }),
    hands: { L: [-0.2, 0.26, -0.24], R: [0.32, -0.12, -0.08] },
  },
]
const key = ({ frame, hip, yaw, ahead = 0, lean, look, L, R, hands }: Moment): Key => {
  const way = (degrees: number): V3 => {
    const angle = (degrees * Math.PI) / 180
    return [-Math.cos(angle), -Math.sin(angle), 0]
  }
  // Between the way of the hips and of the foot.
  const knee = ({ toes }: Foot): V3 => {
    const [x, y] = way(yaw)
    const flat = Math.hypot(toes[0], toes[1]) || 1
    return [x + toes[0] / flat, y + toes[1] / flat, 0.2]
  }
  const [back, left] = [way(yaw + ahead + 180), way(yaw + ahead + 90)]
  const elbow = (out: number): V3 => [back[0] + out * left[0], back[1] + out * left[1], 0]
  return {
    t: frame / (2 * HALF),
    hip,
    pelvis: { yaw, pitch: lean * 0.7 },
    chest: { yaw: yaw + ahead, pitch: lean },
    face: { yaw: look, pitch: 4 },
    hands,
    elbows: { L: elbow(0.4), R: elbow(-0.4) },
    ...feet({ L, R }),
    knees: { L: knee(L), R: knee(R) },
  }
}

export const scene = authored(
  bothSides({ handsOnChest: true, keys: [...running, ...turn.map(key)] }, 90),
  { camera: { yaw: 12, pitch: 9 }, still: 25.5 / 72 },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'footR', from: 0.34, to: 0.38 },
    { point: 'ballL', from: 0.34, to: 0.38 },
    { point: 'footL', from: 0.84, to: 0.88 },
    { point: 'ballR', from: 0.84, to: 0.88 },
  ],
  holds: [],
  quick: 38,
}
