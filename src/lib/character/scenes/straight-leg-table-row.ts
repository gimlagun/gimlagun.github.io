import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { lyingSides } from '../poses'
import { rowed, underBar } from '../rows'
import { authored } from '../scene'
import { overEdge, tableAt, THICK, TOP } from './table-row'

// The table row in one line from the heels to the head. The chest comes up to the edge.
const GRIP = 0.23
const WRIST = [-0.045, THICK + 0.02]
const { bar: edge, pose } = underBar({ height: TOP - THICK, out: GRIP, wrist: WRIST })
const [x, z] = [edge[0] + (WRIST[0] ?? 0), edge[2] + (WRIST[1] ?? 0)]
const table = tableAt(edge[0])
const movement: Movement = {
  keys: dense(36, (t) => ({
    ...pose(rowed(t)).body,
    hands: lyingSides((side) => [x, side * GRIP, z]),
    // Out and down, on this side of the edge.
    elbows: lyingSides((side) => [0.35, side * 0.7, -1]),
  })),
  gear: () => table,
}

export const scene = overEdge(
  authored(movement, { camera: { yaw: 26, pitch: 8 }, still: 0.42, reps: 1 }),
)

export const checks: SceneChecks = {
  planted: [{ point: 'heelL' }, { point: 'heelR' }],
  holds: holding('table'),
}
