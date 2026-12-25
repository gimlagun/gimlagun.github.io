import { add, frameOf, lerp, type Gear, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { benchPost } from '../equipment/furniture'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { dumbbells, feet, onToes, sides, SPINE, spot } from '../poses'
import { elbowsBack, hangs, inFists, onTrunk, rowed } from '../rows'
import { authored } from '../scene'

// Chest down on a pad at 45 degrees, legs long behind it on the balls of the feet. The dumbbells hang
// beside the pad and come up to the ribs.
const hip: V3 = [0.1, 0, 0.8]
const trunk = { pitch: 47 }
const { f, u } = frameOf(trunk)
const neck = add(hip, u, SPINE)
const on = sides((_, k) => onToes(spot(k, 0.5, { out: 0.13, toesOut: 4 }), 32))
const OUT = 0.26
const low = (side: 1 | -1): V3 => [neck[0], side * OUT, neck[2] - hangs(OUT)]
const high = (side: 1 | -1) => onTrunk(neck, trunk, { forward: 0.03, down: 0.28, out: side * OUT })

/** On the front of the trunk, from the hips up. */
const under = (up: number, off = 0.155) => add(add(hip, f, off), u, up)
const [top, foot] = [under(0.45), under(0.07)]
const bench: Gear[] = [
  {
    kind: 'slab',
    a: top,
    b: foot,
    across: [0, 1, 0],
    wide: 0.26,
    thick: 0.07,
    name: 'bench',
  },
  benchPost(top[0] + 0.05, top[2] - 0.07),
  benchPost(foot[0] - 0.03, foot[2]),
  {
    kind: 'rod',
    a: [top[0] + 0.05, 0, 0.02],
    b: [foot[0] + 0.12, 0, 0.02],
    r: 0.022,
    name: 'bench',
  },
]
const movement: Movement = {
  grips: true,
  keys: dense(36, (t) => ({
    hip,
    pelvis: trunk,
    chest: trunk,
    face: { pitch: 30 },
    ...feet(on),
    knees: [-1, 0, -0.4],
    hands: sides((side) => lerp(low(side), high(side), rowed(t))),
    elbows: elbowsBack(trunk, 0.3),
  })),
  gear: (body) => [...bench, ...dumbbells()(body)],
}

export const scene = inFists(authored(movement, { camera: { yaw: 34, pitch: 9 }, still: 0.42 }))

export const checks: SceneChecks = {
  planted: [{ point: 'ballL' }, { point: 'ballR' }],
  holds: holding('dumbbellL', 'dumbbellR'),
}
