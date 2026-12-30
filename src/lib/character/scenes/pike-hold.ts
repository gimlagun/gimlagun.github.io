import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, HIP, SHOULDER, sub, unit, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { feet, onToes, sides, spine, withHead, type Pose } from '../poses'
import { authored, heldDuring } from '../scene'
import { breathing } from '../supports'

// Straight arms upright under the shoulders, and the hips high above the middle between hands and feet.
// Nothing moves but the breath, twice in the loop.
const LEG = MANNEQUIN.thigh + MANNEQUIN.shin - 0.002
const [WRIST, WIDE] = [0.045, 0.2]
const ARM = Math.sqrt(
  (MANNEQUIN.upperArm + MANNEQUIN.forearm - 0.002) ** 2 - (WIDE - SHOULDER) ** 2,
)
const HAND_X = -0.36
const on = sides((side) => onToes({ ball: [0.2, side * HIP, 0], toward: 0 }, 22))
const ankle: V3 = [on.L.ankle[0], 0, on.L.ankle[2]]

const NECK: V3 = [HAND_X, 0, WRIST + ARM - 0.0005]
const hipFrom = (pelvis: number, chest: number) =>
  sub(NECK, spine({ pitch: pelvis }, { pitch: chest }))
/** The pelvis that leaves the shoulders over the hands and the feet where they are, on straight legs. The
 * chest leans as much, or as it is given. */
function pelvisFor(chest?: number): number {
  let [from, to] = [90, 170]
  for (let i = 0; i < 30; i += 1) {
    const middle = (from + to) / 2
    if (Math.hypot(...sub(hipFrom(middle, chest ?? middle), ankle)) > LEG) to = middle
    else from = middle
  }
  return (from + to) / 2
}
const FLAT = pelvisFor()

function pose(breath: number): Pose {
  const chest = FLAT - 4 * breath
  const pelvis = pelvisFor(chest)
  return {
    hip: hipFrom(pelvis, chest),
    pelvis: { pitch: pelvis },
    chest: { pitch: chest },
    // At the feet.
    face: { pitch: 150 },
    ...feet(on),
    knees: [-1, 0, 0],
    hands: sides((side): V3 => [HAND_X, side * WIDE, WRIST]),
    elbows: sides((side): V3 => [1, side * 0.6, 0]),
  }
}

const movement: Movement = {
  fingers: [-1, 0, 0],
  keys: dense(24, (t) => pose(breathing(t))),
}

/** The head hangs between the arms. */
export const scene = withHead(
  authored(movement, { camera: { yaw: 30, pitch: 9 }, still: 0, parts: heldDuring([0, 1], 8) }),
  ({ neck }) => add(neck, unit([-0.35, 0, -1]), 0.21),
)

export const checks: SceneChecks = {
  planted: [{ point: 'handL' }, { point: 'handR' }, { point: 'ballL' }, { point: 'ballR' }],
  holds: [],
}
