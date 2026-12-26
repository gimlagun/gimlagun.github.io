import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { HIP, lerp, unit, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import { flat, onHips, spot } from '../poses'
import { authored } from '../scene'

// Hands on the hips. The weight goes over the right foot first; then the left knee comes up to hip height and
// stays there, with the hips level.
const stand = flat(spot('R', -0.1, { out: 0.07, toesOut: 3 }))
const down = flat(spot('L', -0.1, { out: 0.1, toesOut: 3 }))
const SHIFT = 0.035
const HEIGHT = 0.908
const UP: V3 = [-MANNEQUIN.thigh + 0.01, SHIFT - HIP - 0.01, HEIGHT - MANNEQUIN.shin]

export const scene = authored(
  {
    handsOnChest: true,
    keys: dense(60, (t) => {
      const over = ease(
        [
          [0.02, 0],
          [0.13, 1],
          [0.87, 1],
          [0.98, 0],
        ],
        t,
      )
      const up = ease(
        [
          [0.08, 0],
          [0.26, 1],
          [0.76, 1],
          [0.93, 0],
        ],
        t,
      )
      return {
        hip: [0, SHIFT * over, HEIGHT],
        pelvis: {},
        chest: {},
        feet: { L: lerp(down.ankle, UP, up), R: stand.at },
        toes: { L: unit(lerp(down.toes, [-1, 0, -0.2], up)), R: stand.toes },
        instep: { L: unit(lerp(down.instep, [-0.2, 0, 1], up)), R: stand.instep },
        knees: { L: [-1, 0, 0.3 * up], R: [-1, 0, 0] },
        ...onHips,
      }
    }),
  },
  { camera: { yaw: 40, pitch: 8 }, still: 0.5 },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'footR' },
    { point: 'footL', from: 0.94, to: 0.07 },
    { point: 'handL', on: 'torso' },
    { point: 'handR', on: 'torso' },
  ],
  holds: [],
}
