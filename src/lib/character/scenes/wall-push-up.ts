import { add, frameOf, HIP, SHOULDER } from '../body'
import type { SceneChecks } from '../checks/types'
import { wallPanel } from '../equipment/furniture'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { feet, rolling, type Pose } from '../poses'
import { solve } from '../rows'
import { authored } from '../scene'
import { ARM, both, LEG, repetition, SPINE, withFingers, WRIST } from './push-up'

// An arm's length from the wall, in one line from the ankles to the head. The body tips toward the wall
// over the balls of the feet, and the heels come up a little.
const [WALL, OUT, HEIGHT] = [-0.78, 0.2, 1.36]
const wrist = WALL + WRIST
const LOW = 23
const foot = (lean: number) =>
  both((side) => rolling({ ball: [-0.1, side * HIP, 0], toward: 0 }, Math.max(0, lean - 10)))

function leaning(lean: number) {
  const turn = { pitch: lean }
  const { u } = frameOf(turn)
  const on = foot(lean)
  const hip = add([on.R.ankle[0], 0, on.R.ankle[2]], u, LEG)
  return { on, turn, hip, neck: add(hip, u, SPINE) }
}
/** Leaning on straight arms. */
const TOP = solve(0, LOW, (lean) => {
  const { neck } = leaning(lean)
  return ARM - Math.hypot(neck[0] - wrist, OUT - SHOULDER, neck[2] - HEIGHT)
})

function pose(down: number): Pose {
  const { on, turn, hip } = leaning(TOP + (LOW - TOP) * down)
  return {
    hip,
    pelvis: turn,
    chest: turn,
    face: { pitch: turn.pitch - 8 },
    ...feet(on),
    knees: [-1, 0, 0],
    hands: both((side) => [wrist, side * OUT, HEIGHT]),
    elbows: both((side) => [0.2, side * 0.8, -1]),
  }
}

const movement: Movement = {
  onBall: ['L', 'R'],
  keys: dense(24, (t) => pose(repetition(t))),
  gear: () => [{ ...wallPanel(WALL, 1, 1.85), name: 'wall' }],
}

export const scene = withFingers(
  authored(movement, { camera: { yaw: 35, pitch: 8 }, still: 0.54, reps: 1 }),
  both(() => [0, 0, 1]),
)

export const checks: SceneChecks = {
  planted: [
    { point: 'handL', on: 'wall' },
    { point: 'handR', on: 'wall' },
    { point: 'ballL' },
    { point: 'ballR' },
  ],
  holds: [],
}
