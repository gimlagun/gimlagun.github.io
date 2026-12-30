import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, frameOf, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { feet, flat, kneesOver, onHeel, sides, spot, type Pose } from '../poses'
import { authored, heldDuring, type Part } from '../scene'
import { alive } from '../stretches'

// The left heel, nearest to the viewer, a short step in front with that leg straight and the toes up.
// The hips go back over the bent right leg, the flat back leans and the hands rest on the hips.
const on = { L: onHeel(spot('L', -0.38, { out: 0.1 }), 30), R: flat(spot('R', 0, { out: 0.1 })) }
const STRAIGHT = MANNEQUIN.thigh + MANNEQUIN.shin - 0.002

function hinge(down: number): Pose {
  const x = 0.03 + 0.12 * down
  const [ax, , az] = on.L.ankle
  const hip: V3 = [x, 0, az + Math.sqrt(STRAIGHT ** 2 - (x - ax) ** 2 - 0.01 ** 2)]
  const turn = { pitch: 4 + 50 * down }
  const { f, u } = frameOf(turn)
  const back = add(add([0, 0, 0], f, -1), u, -0.1)
  return {
    hip,
    pelvis: turn,
    chest: turn,
    face: { pitch: 4 + 34 * down },
    ...feet(on),
    knees: kneesOver(hip, turn, on),
    hands: sides((side) => add(add(add(hip, u, 0.12), f, 0.01), [0, side * 0.2, 0])),
    elbows: sides((side) => add(back, [0, side, 0])),
  }
}

const HOLD: Part = [0.32, 0.74]
export const scene = authored(
  {
    keys: dense(36, (t) =>
      hinge(
        alive(
          ease(
            [
              [0.03, 0],
              [0.3, 1],
              [0.75, 1],
              [0.98, 0],
            ],
            t,
          ),
          t,
          HOLD,
        ),
      ),
    ),
  },
  { camera: { yaw: 30, pitch: 8 }, still: 0.5, shows: 'left', parts: heldDuring(HOLD, 4) },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'heelL' },
    { point: 'footR' },
    { point: 'handL', on: 'torso' },
    { point: 'handR', on: 'torso' },
  ],
  holds: [],
}
