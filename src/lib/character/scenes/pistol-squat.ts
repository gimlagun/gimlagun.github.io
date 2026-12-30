import type { SceneChecks } from '../checks/types'
import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, HIP, RAD, type V3 } from '../body'
import { flat, spot, squats, swung } from '../poses'
import { authored } from '../scene'

// On the left leg, nearest to the viewer, under the middle of the body. The other one stays straight
// and swings forward from the hip, and the arms reach out against the weight of the hips.
const LEG = MANNEQUIN.thigh + MANNEQUIN.shin - 0.001
const FOOT = spot('L', -0.1, { out: 0.03, toesOut: 4 })
const { ankle: STAND } = flat(FOOT)

const keys = squats({
  on: { L: FOOT, R: FOOT },
  height: 0.35,
  lean: 40,
  pelvis: 0.6,
  over: [0, 0],
  hands: (down) => swung(8 + 112 * down, { out: 0.2 - 0.03 * down }),
}).map((key) => {
  const [x, , z] = key.hip
  const down = Math.max(0, (0.9 - z) / 0.55)
  const angle = (14 + 74 * down ** 0.75) * RAD
  const [c, s] = [Math.cos(angle), Math.sin(angle)]
  const ahead: V3 = [-c, 0, s]
  const free = add([x, HIP, z], [-s, 0.03, -c], LEG)
  return {
    ...key,
    feet: { L: STAND, R: free },
    toes: { L: key.toes.L, R: ahead },
    instep: { L: [0, 0, 1] as V3, R: [s, 0, c] as V3 },
    knees: Array.isArray(key.knees) ? key.knees : { L: key.knees.L, R: ahead },
  }
})

export const scene = authored(
  { handsOnChest: true, keys },
  { camera: { yaw: 35, pitch: 9 }, still: 0.5, reps: 1, shows: 'left' },
)

export const checks: SceneChecks = { planted: [{ point: 'footL' }], holds: [] }
