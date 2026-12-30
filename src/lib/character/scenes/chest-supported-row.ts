import { lerp, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { dumbbells, sides } from '../poses'
import { chestOnPad, elbowsBack, hangs, inFists, onTrunk, rowed } from '../rows'
import { authored } from '../scene'

// The dumbbells hang beside the pad and come up to the ribs.
const { pose, trunk, neck, bench } = chestOnPad()
const OUT = 0.26
const low = (side: 1 | -1): V3 => [neck[0], side * OUT, neck[2] - hangs(OUT)]
const high = (side: 1 | -1) => onTrunk(neck, trunk, { forward: 0.03, down: 0.28, out: side * OUT })

const movement: Movement = {
  grips: true,
  keys: dense(36, (t) => ({
    ...pose,
    hands: sides((side) => lerp(low(side), high(side), rowed(t))),
    elbows: elbowsBack(trunk, 0.3),
  })),
  gear: (body) => [...bench, ...dumbbells()(body)],
}

export const scene = inFists(
  authored(movement, { camera: { yaw: 34, pitch: 9 }, still: 0.42, reps: 1 }),
)

export const checks: SceneChecks = {
  planted: [{ point: 'ballL' }, { point: 'ballR' }],
  holds: holding('dumbbellL', 'dumbbellR'),
}
