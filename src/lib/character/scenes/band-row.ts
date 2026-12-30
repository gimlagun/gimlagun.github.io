import { add, lerp, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import { equipped, sides, SPINE, squat, stance } from '../poses'
import { elbowsBack, hangs, inFists, onTrunk, rowed } from '../rows'

// Standing tall away from the post, one foot a little in front. The elbows go back past the ribs.
const body = squat({ on: stance({ width: 0.24, stagger: 0.24 }), height: 0.885, lean: 0 })
const neck = add(body.hip, [0, 0, 1], SPINE)
const [OUT, DROP] = [0.2, 0.12]
const low = (side: 1 | -1): V3 => [neck[0] - hangs(OUT, DROP), side * OUT, neck[2] - DROP]
const high = (side: 1 | -1) =>
  onTrunk(neck, body.chest, { forward: 0.07, down: 0.26, out: side * 0.24 })

export const scene = inFists(
  equipped(
    'band-row',
    {
      grips: true,
      keys: dense(36, (t) => ({
        ...body,
        hands: sides((side) => lerp(low(side), high(side), rowed(t))),
        elbows: elbowsBack(body.chest, 0.4),
      })),
    },
    { camera: { yaw: 32, pitch: 8 }, still: 0.42, reps: 1 },
  ),
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  // The post is part of the band's name, and the hands move away from it.
  holds: [
    { hand: 'L', what: 'bandAnchor', slides: true },
    { hand: 'R', what: 'bandAnchor', slides: true },
  ],
}
