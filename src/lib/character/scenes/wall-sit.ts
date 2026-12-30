import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { HIP, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { wallPanel } from '../equipment/furniture'
import { dense, ease } from '../keys'
import { atSides, feet, flat, kneesOver, stance } from '../poses'
import { authored, heldDuring, type Part } from '../scene'
import { breath } from '../stretches'

// The feet are already in front of the wall. The back slides down it until the thighs are level with the knees
// over the ankles, stays there for two breaths and slides up again.
const spots = stance({ width: 0.24, toesOut: 5, x: -0.4 })
const on = { L: flat(spots.L), R: flat(spots.R) }
const { ankle } = on.R
const LEG = MANNEQUIN.thigh + MANNEQUIN.shin - 0.012
const HIGH = ankle[2] + Math.sqrt(LEG ** 2 - ankle[0] ** 2 - (ankle[1] - HIP) ** 2)
const LOW = ankle[2] + MANNEQUIN.shin

const HOLD: Part = [0.26, 0.78]
export const scene = authored(
  {
    handsOnChest: true,
    keys: dense(48, (t) => {
      const down = ease(
        [
          [0.03, 0],
          [0.24, 1],
          [0.8, 1],
          [0.98, 0],
        ],
        t,
      )
      const hip: V3 = [0, 0, HIGH + (LOW - HIGH) * down]
      return {
        hip,
        pelvis: {},
        chest: { pitch: -0.8 * breath(t, ...HOLD) },
        ...feet(on),
        knees: kneesOver(hip, {}, on),
        ...atSides(0, 0.28),
      }
    }),
    gear: () => [{ ...wallPanel(0.135, -1, 1.75), name: 'wall' }],
  },
  { camera: { yaw: 32, pitch: 9 }, still: 0.5, parts: heldDuring(HOLD, 8) },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'footL' },
    { point: 'footR' },
    { point: 'back', on: 'wall', from: 0.25, to: 0.79 },
  ],
  holds: [],
}
