import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, RAD, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { wallPanel } from '../equipment/furniture'
import { dense } from '../keys'
import { feet, flat, sides, spot } from '../poses'
import { authored, heldDuring, type Part } from '../scene'
import { alive, palmsOn, stretched } from '../stretches'

// Hands on a wall and the left foot, nearest to the viewer, a step back. That leg stays straight with its heel
// down while the hips and the chest go toward the wall over the bending front knee.
const WALL = -0.485
const on = {
  L: flat(spot('L', 0.4, { out: 0.09, toesOut: 0 })),
  R: flat(spot('R', -0.21, { out: 0.1, toesOut: 0 })),
}
const LEG = MANNEQUIN.thigh + MANNEQUIN.shin - 0.003

const HOLD: Part = [0.42, 0.75]
const leaning = authored(
  {
    keys: dense(36, (t) => {
      const lean = alive(stretched(t, [0.4, 0.76]), t, HOLD, 0.1)
      const angle = (24 + 11 * lean) * RAD
      const [x, , z] = add(on.L.ankle, [-Math.sin(angle), 0, Math.cos(angle)], LEG)
      const hip: V3 = [x, 0, z]
      const turn = { pitch: 11 + 9 * lean }
      return {
        hip,
        pelvis: turn,
        chest: turn,
        face: { pitch: 4 + 6 * lean },
        ...feet(on),
        knees: [-1, 0, 0],
        hands: sides((side) => [WALL + 0.045, side * 0.19, 1.2]),
        elbows: sides((side) => [0.3, side * 0.5, -1]),
      }
    }),
    gear: () => [{ ...wallPanel(WALL, 1, 1.75), name: 'wall' }],
  },
  { camera: { yaw: 26, pitch: 8 }, still: 0.58, shows: 'left', parts: heldDuring(HOLD, 4) },
)
export const scene = palmsOn(leaning, ['L', 'R'])

export const checks: SceneChecks = {
  planted: [
    { point: 'footL' },
    { point: 'footR' },
    { point: 'handL', on: 'wall' },
    { point: 'handR', on: 'wall' },
  ],
  holds: [],
}
