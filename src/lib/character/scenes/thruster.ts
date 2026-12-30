import type { SceneChecks } from '../checks/types'
import { elbowsRound, handsAt, holding, liftedBar, RACK, timeline, under } from '../cleans'
import { ease } from '../keys'
import { along, type Reach } from '../overhead'
import { stance, type Pose } from '../poses'
import { authored } from '../scene'

// A full front squat and a press in one go. The arms wait until the legs are nearly straight, and the bar
// comes back to the shoulders just before the next squat.
const FRAMES = 78
const PATH: [number, Reach][] = [
  [0, [0.1, 0.26, 0.1]],
  [0.3, [0.15, 0.262, 0.2]],
  [0.65, [0.125, 0.262, 0.37]],
  [1, [0, 0.25, 0.534]],
]
const on = stance({ width: 0.36, toesOut: 14 })
const depth = (t: number) =>
  ease(
    [
      [0, 0],
      [25 / FRAMES, 1],
      [28 / FRAMES, 1],
      [41 / FRAMES, 0],
    ],
    t,
  )
const press = (t: number) =>
  ease(
    [
      [38 / FRAMES, 0],
      [49 / FRAMES, 1],
      [57 / FRAMES, 1],
      [76 / FRAMES, 0],
    ],
    t,
  )
const pose = (t: number): Pose => {
  const [down, up] = [depth(t), press(t)]
  const stand = under(on, {
    lower: 0.5 * down,
    lean: 18 * down - 3 * Math.sin(Math.PI * up),
    over: [RACK[0] * (1 - 0.7 * up), RACK[1]],
  })
  const hands = handsAt(stand, along(PATH, up))
  return { ...stand, hands, elbows: elbowsRound(stand, hands, -110 + 70 * Math.min(1, 1.6 * up)) }
}

const camera = { yaw: 50, pitch: 8 }
export const scene = holding(
  authored(
    {
      grips: true,
      onBall: ['L', 'R'],
      keys: timeline(FRAMES, [[0, FRAMES - 2, (u) => pose((u * (FRAMES - 2)) / FRAMES)]]),
    },
    { camera, still: 0.35, reps: 1 },
  ),
  (body, t) => liftedBar(camera, body, 1 - Math.min(1, press(t) / 0.25)),
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'barbell' },
    { hand: 'R', what: 'barbell' },
  ],
}
