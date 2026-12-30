import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { HIP, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { wallPanel } from '../equipment/furniture'
import { dense, ease } from '../keys'
import { atSides, feet, onHeel, sides, spot } from '../poses'
import { authored } from '../scene'

// Back and hips on a wall, straight legs and the feet a step in front of it. The toes come up as far as
// they go while the heels stay down and the knees stay straight.
const [WALL, UP] = [0.135, 30]
const place = (up: number) => sides((_, k) => onHeel(spot(k, -0.4, { out: 0.11, toesOut: 4 }), up))
const LEG = MANNEQUIN.thigh + MANNEQUIN.shin - 0.004
/** Where straight legs hold the hips, against the wall. */
function hipsOver(on: ReturnType<typeof place>): V3 {
  const [x, y, z] = on.R.ankle
  return [0, 0, z + Math.sqrt(LEG ** 2 - x * x - (Math.abs(y) - HIP) ** 2)]
}

export const scene = authored(
  {
    handsOnChest: true,
    keys: dense(36, (t) => {
      const up = ease(
        [
          [0.05, 0],
          [0.36, 1],
          [0.54, 1],
          [0.95, 0],
        ],
        t,
      )
      const on = place(UP * up)
      return {
        hip: hipsOver(on),
        pelvis: {},
        chest: {},
        face: { pitch: 6 },
        ...feet(on),
        knees: [-1, 0, 0.3],
        ...atSides(0, 0.28),
      }
    }),
    gear: () => [{ ...wallPanel(WALL, -1, 1.75), name: 'wall' }],
  },
  { camera: { yaw: 32, pitch: 8 }, still: 0.45, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [{ point: 'heelL' }, { point: 'heelR' }],
  holds: [],
}
