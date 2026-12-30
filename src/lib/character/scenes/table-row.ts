import { add, type Gear, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { lyingFoot, lyingSides } from '../poses'
import { hangs, rowed, underEdge } from '../rows'
import { authored, type CharacterScene } from '../scene'

// Under a table with the head outside, the knees bent and the feet flat. The hands stay on the edge and
// the chest comes up to it.
export const [TOP, THICK] = [0.78, 0.04]
/** The edge that the hands hold. */
const EDGE = -0.2
const GRIP = 0.23
const WRIST: V3 = [EDGE - 0.045, 0, TOP + 0.02]
const on = lyingSides((side) => lyingFoot(EDGE + 0.72, side * 0.12))
const AHEAD = 0.05
const low: V3 = [WRIST[0] - AHEAD, 0, WRIST[2] - hangs(GRIP, AHEAD)]
const high: V3 = [EDGE - 0.17, 0, TOP - THICK - 0.115]

/** A table whose near edge is at `edge`, open to the left. */
export const tableAt = (edge: number): Gear[] => [
  ...[edge + 0.1, edge + 0.86].flatMap((x) =>
    [-0.42, 0.42].map((y): Gear => ({
      kind: 'rod',
      a: [x, y, 0],
      b: [x, y, TOP - THICK],
      r: 0.022,
      name: 'table',
    })),
  ),
  {
    kind: 'box',
    min: [edge, -0.46, TOP - THICK],
    max: [edge + 0.95, 0.46, TOP],
    hides: true,
    name: 'table',
  },
]
const table = tableAt(EDGE)
const movement: Movement = {
  keys: dense(36, (t) => {
    const up = rowed(t)
    const body = underEdge(on, [
      low[0] + (high[0] - low[0]) * up,
      0,
      low[2] + (high[2] - low[2]) * up,
    ])
    return {
      ...body,
      hands: lyingSides((side) => [WRIST[0], side * GRIP, WRIST[2]]),
      // Out and down, on this side of the edge.
      elbows: lyingSides((side) => [0.35, side * 0.7, -1]),
    }
  }),
  gear: () => table,
}
/** The fingers lie over the edge. */
export const overEdge = (plain: CharacterScene): CharacterScene => ({
  ...plain,
  body: (t: number) => {
    const body = plain.body(t)
    const over = (arm: (typeof body.arms)['L']) => ({ ...arm, tip: add(arm.end, [0.05, 0, 0]) })
    return { ...body, arms: { L: over(body.arms.L), R: over(body.arms.R) } }
  },
})
export const scene = overEdge(
  authored(movement, { camera: { yaw: 26, pitch: 8 }, still: 0.42, reps: 1 }),
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: holding('table'),
}
