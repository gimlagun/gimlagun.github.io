import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import { sides } from '../poses'
import { authored, heldDuring, type Part } from '../scene'
import { alive, stretched } from '../stretches'

// Soles together and the hands on the ankles. The knees sink by their own weight and the chest leans over
// them with a long back.
const HOLD: Part = [0.44, 0.73]
export const scene = authored(
  {
    grips: true,
    keys: dense(30, (t) => {
      const over = alive(stretched(t, [0.42, 0.74]), t, HOLD, 0.1)
      const lean = { pitch: 4 + 24 * over }
      return {
        hip: [0, 0, 0.115],
        pelvis: { pitch: 1 + 21 * over },
        chest: lean,
        face: { pitch: 2 + 14 * over },
        feet: sides((side) => [-0.3, side * 0.09, 0.06]),
        toes: { L: [-1, 0, 0.05], R: [-1, 0, 0.05] },
        instep: sides((side) => [0, side, 0.1]),
        knees: sides((side) => [-0.1, side, 0.5 - 0.27 * over]),
        hands: sides((side) => [-0.275, side * 0.125, 0.135]),
        elbows: sides((side) => [0.4, side, 0]),
      }
    }),
  },
  { camera: { yaw: 50, pitch: 16 }, still: 0.55, parts: heldDuring(HOLD, 4) },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'hip' },
    { point: 'ankleL' },
    { point: 'ankleR' },
    { point: 'handL', on: 'shinL' },
    { point: 'handR', on: 'shinR' },
  ],
  holds: [],
  touching: [
    { parts: ['handL', 'shinL'], upTo: 5 },
    { parts: ['handR', 'shinR'], upTo: 5 },
    { parts: ['handL', 'shoeL'], upTo: 5 },
    { parts: ['handR', 'shoeR'], upTo: 5 },
  ],
}
