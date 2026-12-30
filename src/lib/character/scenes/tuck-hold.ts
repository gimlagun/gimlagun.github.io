import { add, lerp, unit, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import { sides, spine, squat, stance, withHead, type Pose } from '../poses'
import { authored, heldDuring } from '../scene'
import { breathing, heldUp } from '../supports'

// The tuck of a downhill skier: into it once, a long hold with two breaths, and up again. The back stays
// as long as it was while standing, and the weight over the middle of the feet.
const on = stance({ width: 0.22, toesOut: 4 })
const TALL = squat({ on }).hip[2]
const [LOW, LEAN] = [0.53, 66]

function tucked(down: number, breath: number): Pose {
  const lean = (LEAN - 1.5 * breath) * down
  const body = squat({
    on,
    height: TALL + (LOW - TALL) * down,
    lean,
    pelvis: lean,
    over: [0.045 - 0.065 * down, -0.16 * down],
  })
  const neck = add(body.hip, spine(body.pelvis, body.chest))
  return {
    ...body,
    face: { pitch: 8 * down },
    // From the sides to together in front of the face.
    hands: sides((side) =>
      add(neck, lerp([-0.01, side * 0.25, -0.52], [-0.4, side * 0.05, 0.02], down)),
    ),
    elbows: sides((side): V3 => lerp([1, side * 0.4, 0], [0.3, side * 0.45, -1], down)),
  }
}

/** The neck bends back, so that the head looks ahead. */
export const scene = withHead(
  authored(
    { keys: dense(48, (t) => tucked(heldUp(t), breathing(t))) },
    { camera: { yaw: 34, pitch: 9 }, still: 0.5, parts: heldDuring([0.25, 0.75], 4) },
  ),
  ({ neck, chest, face }) => add(neck, unit(lerp(chest.u, face.u, 0.35)), 0.21),
)

export const checks: SceneChecks = {
  planted: [
    { point: 'footL' },
    { point: 'footR' },
    { point: 'handL', on: 'handR', from: 0.21, to: 0.79 },
  ],
  holds: [],
  touching: [{ parts: ['handL', 'handR'], upTo: 6 }],
}
