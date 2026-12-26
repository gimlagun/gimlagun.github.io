import type { SceneChecks } from '../checks/types'
import { SHOULDER, unit, type V3 } from '../body'
import { dense, ease } from '../keys'
import { FEET } from '../overhead'
import { squat, turned } from '../poses'
import { armsOf, type Arm } from '../raises'
import { authored } from '../scene'

// Straight arms out to the sides. Three circles forward, each bigger than the one before, until the arms
// pass close to the ears. They come down at the sides, and three circles backward follow.
const REACH = 0.537
/** Of the loop, for each way round. */
const HALF = 0.5

/** Where the arms are on a circle: `turn` in circles from the top, and `size` from 0 to 1. */
function circling(turn: number, size: number): Arm {
  const angle = turn * 2 * Math.PI
  const [up, ahead] = [Math.cos(angle), Math.sin(angle)]
  // A shoulder reaches far less behind the body than in front of it.
  const wide = 0.15 + 0.55 * ((1 - ahead) / 2) ** 3
  const way = unit([
    size * ahead * (ahead > 0 ? 1 : 0.45 + 0.55 * (1 - size)),
    1 + (wide - 1) * size,
    size * up,
  ])
  const hand: V3 = [REACH * way[0], SHOULDER + REACH * way[1], REACH * way[2]]
  return { hand, elbow: [-1, 0, -0.6] }
}

const arms = (t: number): Arm => {
  const [back, u] = [t >= HALF, (t % HALF) / HALF]
  const turn = Math.min(1, Math.max(0, (u - 0.05) / 0.8))
  // Slower as the circles grow: the hands travel farther.
  const turns = 3 * (1 - (1 - turn) ** 1.55)
  const size = ease(
    [
      [0, 0],
      [0.07, 0.16],
      [0.3, 0.2],
      [0.8, 1],
      [0.86, 1],
      [0.99, 0],
    ],
    u,
  )
  return circling(back ? -turns : turns, size)
}
const stand = squat({ on: FEET })
const onChest = { handsOnChest: true }

export const scene = authored(
  {
    ...onChest,
    keys: dense(108, (t) => ({ ...stand, ...armsOf(arms(t)) })).map((key) =>
      turned(key, 90, onChest),
    ),
  },
  { camera: { yaw: 38, pitch: 8 }, still: 0.2 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [],
}
