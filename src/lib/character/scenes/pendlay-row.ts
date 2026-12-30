import type { V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { dense } from '../keys'
import { barInFront, equipped, sides, stance } from '../poses'
import { bentOver, elbowsBack, hangs, onTrunk, rowed, solve } from '../rows'

// The back is level and the bar starts on the floor every time: fast to the lower chest, down with
// control and a stop on the plates. The shoulders are a little ahead of the bar, so that it goes up
// close to the knees, almost straight.
const GRIP = 0.26
const PLATE = 0.215
const SHOULDERS = -0.18
const AHEAD = 0.07
const on = stance({ width: 0.26, toesOut: 10 })
const trunk = (leg: number) => bentOver(on, { lean: 90, shoulders: SHOULDERS, leg })
const { neck, ...body } = trunk(
  solve(0.55, 0.82, (leg) => trunk(leg).neck[2] - hangs(GRIP, AHEAD) - PLATE - 0.012),
)
const low: V3 = [neck[0] + AHEAD, 0, neck[2] - hangs(GRIP, AHEAD)]
const high = onTrunk(neck, body.chest, { forward: 0.137, down: 0.183, out: 0 })

export const scene = barInFront(
  equipped(
    'pendlay-row',
    {
      grips: true,
      keys: dense(36, (t) => {
        const up = rowed(t, [
          [0.1, 0],
          [0.36, 1],
          [0.42, 1],
          [0.88, 0],
        ])
        // Up in front of the knees first, then back to the chest.
        const x = low[0] + (high[0] - low[0]) * up ** 7
        const z = low[2] + (high[2] - low[2]) * up
        return {
          ...body,
          hands: sides((side) => [x, side * GRIP, z]),
          elbows: elbowsBack(body.chest, 0.9),
        }
      }),
    },
    { camera: { yaw: 48, pitch: 8 }, still: 0.39, reps: 1 },
  ),
  0.35,
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: holding('barbell'),
}
