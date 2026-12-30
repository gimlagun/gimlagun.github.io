import { add, frameOf, HIP, lerp, RAD, type Gear, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { bothSides, dumbbells, feet, onToes, sides, SPINE, spot } from '../poses'
import { elbowsBack, hangs, inFists, onTrunk } from '../rows'
import { authored } from '../scene'

// A high plank on two dumbbells with the feet wide. One arm rows while the rest keeps still, then the
// other one.
const [OUT, WIDE, WRIST] = [0.21, 0.22, 0.085]
const on = sides((_, k) => onToes(spot(k, 0.8, { out: WIDE, toesOut: 0 }), 70))
const [ax, , az] = on.L.ankle
const leg = Math.sqrt(0.828 ** 2 - (WIDE - HIP) ** 2)
const slope = Math.asin((WRIST + hangs(OUT) - az) / (leg + SPINE))
const trunk = { pitch: 90 - slope / RAD }
const hip: V3 = [ax - leg * Math.cos(slope), 0, az + leg * Math.sin(slope)]
const neck = add(hip, frameOf(trunk).u, SPINE)
const down = sides((side): V3 => [neck[0], side * OUT, WRIST])
const up = onTrunk(neck, trunk, { forward: 0.03, down: 0.27, out: -0.25 })

const movement: Movement = bothSides({
  grips: true,
  keys: dense(
    30,
    (t) => {
      // Twice as fast, for one side.
      const pulled = ease(
        [
          [0.02, 0],
          [0.17, 1],
          [0.22, 1],
          [0.46, 0],
        ],
        t,
      )
      return {
        hip,
        pelvis: trunk,
        chest: trunk,
        face: { pitch: trunk.pitch - 20 },
        ...feet(on),
        knees: [-0.3, 0, -1] as V3,
        hands: { L: lerp(down.L, up, pulled), R: down.R },
        elbows: elbowsBack(trunk, 0.3),
      }
    },
    0.5,
  ),
  gear: (body): Gear[] => dumbbells()(body),
})

export const scene = inFists(
  authored(movement, { camera: { yaw: 35, pitch: 14 }, still: 0.2, reps: 2, shows: 'both' }),
)

export const checks: SceneChecks = {
  planted: [
    { point: 'ballL' },
    { point: 'ballR' },
    { point: 'handR', on: 'dumbbellR', from: 0, to: 0.5 },
    { point: 'handL', on: 'dumbbellL', from: 0.5, to: 1 },
  ],
  holds: holding('dumbbellL', 'dumbbellR'),
}
