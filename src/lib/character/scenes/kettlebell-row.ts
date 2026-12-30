import { add, frameOf, lerp, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import { equipped, feet, flat, kneesOver, onToes, SPINE, spot } from '../poses'
import { elbowsBack, hangs, inFists, onTrunk, rowed } from '../rows'

// A long split stance, with the far hand on the front thigh. The near arm brings the bell to the hip
// beside the back leg, and the trunk keeps still.
const hip: V3 = [0.1, 0, 0.74]
const trunk = { pitch: 56 }
const neck = add(hip, frameOf(trunk).u, SPINE)
const on = {
  L: onToes(spot('L', 0.4, { out: 0.12 }), 34),
  R: flat(spot('R', -0.36, { out: 0.12 })),
}
const knees = { L: [-1, 0, -0.3] as V3, R: kneesOver(hip, trunk, on).R }
const OUT = 0.28
const low: V3 = [neck[0], -OUT, neck[2] - hangs(OUT)]
const high = onTrunk(neck, trunk, { forward: 0.03, down: 0.34, out: -OUT })

export const scene = inFists(
  equipped(
    'kettlebell-row',
    {
      grips: true,
      keys: dense(36, (t) => ({
        hip,
        pelvis: trunk,
        chest: trunk,
        face: { pitch: 34 },
        ...feet(on),
        knees,
        hands: { L: lerp(low, high, rowed(t)), R: [-0.25, 0.125, 0.615] },
        elbows: { L: elbowsBack(trunk, 0.2).L, R: [0.5, 1, 0.2] },
      })),
    },
    { camera: { yaw: 32, pitch: 8 }, still: 0.42, reps: 1, shows: 'left' },
  ),
)

export const checks: SceneChecks = {
  planted: [{ point: 'ballL' }, { point: 'footR' }, { point: 'handR', on: 'thighR' }],
  holds: [{ hand: 'L', what: 'kettlebellL' }],
}
