import type { SceneChecks } from '../checks/types'
import { lerp, type V3 } from '../body'
import { bounce, carried, centreOf, swaying } from '../hops'
import { bothSides, feet, kneesOver, rolling, turned, type Pose } from '../poses'
import { perform } from '../perform'
import { authored } from '../scene'
import { flow } from '../throws'

// Facing the viewer. Half a loop: down on the left foot, twelve frames to take the landing and push off, and
// eight in the air to the right foot, 14 cm high. The weight stays inside the foot that it turns round on.
const HALF = 20
const CONTACT = 12
/** From the middle to the ball of the foot that lands, and to the weight at its farthest. */
const FOOT = 0.54
const WEIGHT = 0.42
const across = swaying(WEIGHT, { at: CONTACT / 2, turn: CONTACT, half: HALF })
const movement = { handsOnChest: true, grips: true, onBall: ['L', 'R'] as ('L' | 'R')[] }

/** The left foot: the ball to the left, behind the figure and up, and the heel. It lands at 0. */
const path = [
  [0, FOOT, -0.06, 0, 18],
  [3, FOOT, -0.06, 0, 0],
  [8, FOOT, -0.06, 0, 0],
  [CONTACT, FOOT, -0.06, 0, 40],
  [13, 0.51, -0.035, 0.07, 46],
  [14, 0.46, 0, 0.12, 49],
  [16, 0.35, 0.09, 0.185, 52],
  [20, 0.08, 0.26, 0.25, 58],
  [26, -0.35, 0.4, 0.19, 62],
  [32, -0.18, 0.17, 0.17, 44],
  [36, 0.24, -0.02, 0.2, 18],
  [38, 0.42, -0.055, 0.14, 16],
] as const
const foot = [1, 2, 3, 4].map((k) =>
  flow(
    path.map((stop) => [stop[0], stop[k] as number] as const),
    2 * HALF,
  ),
)
const placed = (frame: number) =>
  foot.map((value) => value(frame % (2 * HALF))) as [number, number, number, number]
const lean = flow(
  [
    [6, 38],
    [16, 22],
  ],
  HALF,
)
/** How far the knee of the standing leg goes out over the toes, from 0 to 1. A long leg is almost a line
 * from the hip to the foot, so the knee only gets there as it bends. */
const overToes = flow(
  [
    [0, 0.25],
    [3, 1],
    [8.5, 1],
    [CONTACT, 0.35],
    [14, 0],
    [18, 0],
  ],
  HALF,
)

/** In the plan of a figure that faces -x: its left is -y. */
const pose = (s: number, hip: V3): Pose => {
  const [l, r] = [placed(s), placed(s + HALF)]
  const on = {
    L: rolling({ ball: [l[1], -l[0], l[2]], toward: 6 }, l[3]),
    R: rolling({ ball: [r[1], r[0], r[2]], toward: -6 }, r[3]),
  }
  // 1 over the left foot, -1 over the right one.
  const side = Math.cos((Math.PI * (s - CONTACT / 2)) / HALF)
  const pitch = lean(s)
  const pelvis = { pitch: pitch * 0.75, roll: 3 * side, yaw: 4 * side }
  const over = kneesOver(hip, pelvis, on)
  const forward: V3 = [-1, 0, -0.35]
  const guided = lerp(forward, over.L, overToes(s))
  /** One arm: across in front at 1, behind at -1. */
  const arm = (way: number, out: 1 | -1): V3 => [
    0.1 + 0.27 * way,
    out * (0.27 - 0.17 * way - 0.06 * way ** 2),
    -0.4 + 0.08 * way + 0.05 * way ** 2,
  ]
  return {
    hip,
    pelvis,
    chest: { pitch, roll: 7 * side, twist: 16 * side },
    face: { pitch: 8 },
    ...feet(on),
    knees: { L: guided, R: forward },
    hands: { L: arm(-side, 1), R: arm(side, -1) },
    elbows: { L: [0.8, -0.6, -0.4], R: [0.8, 0.6, -0.4] },
  }
}
const weightAt = (s: number, height: number) =>
  carried((hip) => pose(s, hip), [0, -across(s), height], [0.0, -across(s), undefined], movement)
const heightOf = (s: number, hip: number) =>
  centreOf(perform({ ...movement, keys: [{ t: 0, ...weightAt(s, hip) }] }, 0))[2]
const height = bounce(
  [{ lands: 0, leaves: CONTACT, from: heightOf(0, 0.88), to: heightOf(CONTACT, 0.88) }],
  HALF,
)
const keys = Array.from({ length: HALF }, (_, s) => ({
  t: s / (2 * HALF),
  ...turned(
    carried((hip) => pose(s, hip), [0, -across(s), 0.85], [0, -across(s), height(s)], movement),
    90,
    movement,
  ),
}))

const once = authored(bothSides({ ...movement, keys }, 90), {
  camera: { yaw: 12, pitch: 8 },
  still: 0.0625,
  reps: 4,
  start: 0.075,
})
/** To the right and back, twice in a loop. */
export const scene = { ...once, body: (t: number) => once.body((2 * t) % 1) }

export const checks: SceneChecks = {
  planted: [0, 0.5].flatMap((from) => [
    { point: 'ballL', from, to: from + 0.15 },
    { point: 'ballR', from: from + 0.25, to: from + 0.4 },
    { point: 'footL', from: from + 0.04, to: from + 0.1 },
    { point: 'footR', from: from + 0.29, to: from + 0.35 },
  ]),
  holds: [],
  quick: 19,
}
