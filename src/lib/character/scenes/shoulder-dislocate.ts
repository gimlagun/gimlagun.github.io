import type { SceneChecks } from '../checks/types'
import { RAD, SHOULDER } from '../body'
import { bandBetween } from '../cables'
import { dense, ease } from '../keys'
import { FEET, pressing } from '../overhead'
import { squat } from '../poses'
import { authored } from '../scene'

// The hands keep one wide distance and turn round the line of the shoulders with straight elbows: from in
// front of the hips over the head to behind them, and back the same way.
const OUT = 0.54
const REACH = 0.5393
const TURN = Math.sqrt(REACH ** 2 - (OUT - SHOULDER) ** 2)
const [FRONT, BACK] = [19, 341]
const camera = { yaw: 42, pitch: 10 }
const stand = squat({ on: FEET })

export const scene = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: dense(48, (t) => {
      const angle = ease(
        [
          [0.03, FRONT],
          [0.47, BACK],
          [0.53, BACK],
          [0.97, FRONT],
        ],
        t,
      )
      const [ahead, down] = [Math.sin(angle * RAD), Math.cos(angle * RAD)]
      return { ...stand, ...pressing([TURN * ahead, OUT, -TURN * down], [-down, 0, -ahead]) }
    }),
    gear: (body) => bandBetween(camera, body),
  },
  { camera, still: 0.17, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'band' },
    { hand: 'R', what: 'band' },
  ],
}
