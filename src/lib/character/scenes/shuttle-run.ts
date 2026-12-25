import type { SceneChecks } from '../checks/types'
import type { V3 } from '../body'
import { SPRINT, strider } from '../gait'
import type { Key } from '../perform'
import { bothSides, feet, onToes, type Foot } from '../poses'
import { authored } from '../scene'

// Half of the loop runs to the left: more than a stride, three short braking steps, the outside foot
// side-on on the line with the hips low, and out again. The second half is the same the other way
// round, so the next turn is on the other leg. The picture goes along with the runner and stands still
// at the line.
const HALF = 50
const STRIDE = 14
const BRAKE = 18
/** The sprint goes on until both feet are in the air. */
const AIR = 20
const LINE = 36
const LEAVE = 42

const run = strider(SPRINT)
const running: Key[] = Array.from({ length: 2 * AIR + 1 }, (_, i) => ({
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
const FIRST = { x: 0.58, y: -0.06, toward: 0 }
const SECOND = { x: 0.13, y: 0.06 }
const LEFT = { x: -0.2, y: -0.07 }
const PLANT = { x: -0.5, y: 0.04 }
/** The left foot starts to brake while the rest still goes on as in the sprint. */
const braking = down(21, { ...FIRST, heel: 0 })
const sprinting = run(0.5 + 21 / STRIDE)
const landing: Key = {
  t: 21 / (2 * HALF),
  ...sprinting,
  hip: [0, 0, 0.838],
  feet: { ...sprinting.feet, L: braking.at },
  toes: { ...sprinting.toes, L: braking.toes },
  instep: { ...(sprinting.instep as Record<'L' | 'R', V3>), L: braking.instep },
}
const turn: Moment[] = [
  {
    frame: 22.3,
    hip: [0.01, 0, 0.812],
    yaw: 0,
    lean: 8,
    look: 0,
    L: down(22.3, { ...FIRST, heel: 0 }),
    R: up({ x: 0.18, y: 0.06, z: 0.19, toward: 0, heel: 72 }),
    hands: { L: [-0.04, 0.27, -0.36], R: [0.27, -0.17, -0.15] },
  },
  {
    frame: 23.5,
    hip: [0.02, 0, 0.8],
    yaw: 1,
    lean: 3,
    look: 0,
    L: down(23.5, { ...FIRST, heel: 8 }),
    R: up({ x: -0.08, y: 0.06, z: 0.15, toward: 0, heel: 36 }),
    hands: { L: [0.1, 0.27, -0.33], R: [0.17, -0.22, -0.26] },
  },
  {
    frame: 25.5,
    hip: [0.03, 0, 0.795],
    yaw: 4,
    lean: -1,
    look: 2,
    L: down(25.5, { ...FIRST, heel: 40 }),
    R: down(25.5, { ...SECOND, toward: 2, heel: 0 }),
    hands: { L: [0.22, 0.26, -0.25], R: [0.02, -0.27, -0.35] },
  },
  {
    frame: 27,
    hip: [0.03, 0, 0.785],
    yaw: 7,
    lean: -1,
    look: 5,
    L: up({ x: 0.06, y: -0.06, z: 0.12, toward: 3, heel: 58 }),
    R: down(27, { ...SECOND, toward: 3, heel: 0 }),
    hands: { L: [0.22, 0.27, -0.26], R: [0.02, -0.28, -0.35] },
  },
  {
    frame: 28.5,
    hip: [0.03, 0, 0.77],
    yaw: 11,
    lean: 1,
    look: 10,
    L: up({ x: -0.16, y: -0.07, z: 0.1, toward: 8, heel: 24 }),
    R: down(28.5, { ...SECOND, toward: 5, heel: 6 }),
    hands: { L: [0.12, 0.29, -0.32], R: [0.12, -0.27, -0.33] },
  },
  {
    frame: 30,
    hip: [0.03, 0.01, 0.75],
    yaw: 19,
    lean: 4,
    look: 20,
    L: down(30, { ...LEFT, toward: 14, heel: 0 }),
    R: down(30, { ...SECOND, toward: 9, heel: 26 }),
    hands: { L: [0.06, 0.31, -0.34], R: [0.2, -0.25, -0.29] },
  },
  {
    frame: 32,
    hip: [0.04, 0.03, 0.71],
    yaw: 39,
    lean: 12,
    look: 45,
    L: down(32, { ...LEFT, toward: 26, heel: 6 }),
    R: up({ x: -0.17, y: 0.11, z: 0.09, toward: 40, heel: 26 }),
    hands: { L: [0.09, 0.33, -0.34], R: [0.25, -0.25, -0.29] },
  },
  {
    frame: 34.5,
    hip: [0.03, 0.06, 0.64],
    yaw: 66,
    lean: 25,
    look: 84,
    L: down(34.5, { ...LEFT, toward: 55, heel: 14 }),
    R: down(34.5, { ...PLANT, toward: 74, heel: 0 }),
    hands: { L: [0.2, 0.3, -0.36], R: [0.28, -0.28, -0.3] },
  },
  {
    frame: 38.5,
    hip: [-0.03, 0.09, 0.56],
    yaw: 95,
    lean: 36,
    look: 128,
    L: down(LINE, { ...LEFT, toward: 100, heel: 16 }),
    R: down(LINE, { ...PLANT, toward: 78, heel: 0 }),
    hands: { L: [0.26, 0.24, -0.34], R: [0.33, -0.27, -0.33] },
  },
  {
    frame: 42,
    hip: [-0.03, 0.07, 0.6],
    yaw: 122,
    ahead: 8,
    lean: 36,
    look: 160,
    L: down(42, { ...LEFT, toward: 125, heel: 34 }),
    R: down(42, { ...PLANT, toward: 82, heel: 8 }),
    hands: { L: [0.1, 0.32, -0.36], R: [0.33, -0.22, -0.24] },
  },
  {
    frame: 44.5,
    hip: [0, 0.03, 0.72],
    yaw: 152,
    ahead: 5,
    lean: 30,
    look: 176,
    L: up({ x: 0.08, y: 0.05, z: 0.18, toward: 155, heel: 32 }),
    R: down(44.5, { ...PLANT, toward: 92, heel: 30 }),
    hands: { L: [-0.12, 0.3, -0.3], R: [0.3, -0.16, -0.16] },
  },
  {
    frame: 47,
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
  bothSides({ handsOnChest: true, keys: [...running, landing, ...turn.map(key)] }, 90),
  { camera: { yaw: 12, pitch: 9 }, still: 38.5 / 100 },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'footR', from: 0.35, to: 0.42 },
    { point: 'ballL', from: 0.35, to: 0.42 },
    { point: 'footL', from: 0.85, to: 0.92 },
    { point: 'ballR', from: 0.85, to: 0.92 },
  ],
  holds: [],
  quick: 38,
}
