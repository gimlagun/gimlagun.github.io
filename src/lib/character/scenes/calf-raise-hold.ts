import { LEVEL, onStep } from '../ankles'
import { SHOULDER } from '../body'
import type { SceneChecks } from '../checks/types'
import { wallPanel } from '../equipment/furniture'
import { dense } from '../keys'
import { SPINE } from '../poses'
import { authored, heldDuring, type Part } from '../scene'
import { alive, palmsOn, stretched } from '../stretches'

// Up on the balls of both feet, on the floor, and a long hold there. The far hand is on a wall for balance only.
const WALL = -0.56
const HOLD: Part = [0.26, 0.76]

const raising = authored(
  {
    keys: dense(48, (t) => {
      const up = alive(stretched(t, [0.24, 0.78]), t, HOLD, 0.05)
      const { hip, legs } = onStep(LEVEL + (1 - LEVEL) * up, 0.1, 0)
      const neck = hip[2] + SPINE
      return {
        hip,
        pelvis: {},
        chest: {},
        ...legs,
        hands: { L: [hip[0], -SHOULDER - 0.09, neck - 0.52], R: [WALL + 0.045, 0.2, 1.25] },
        elbows: { L: [1, -0.4, 0], R: [0.1, 0.6, -1] },
      }
    }),
    gear: () => [{ ...wallPanel(WALL, 1, 1.85), name: 'wall' }],
  },
  { camera: { yaw: 32, pitch: 9 }, still: 0.5, parts: heldDuring(HOLD, 4) },
)
export const scene = palmsOn(raising, ['R'])

export const checks: SceneChecks = {
  planted: [{ point: 'ballL' }, { point: 'ballR' }, { point: 'handR', on: 'wall' }],
  holds: [],
}
